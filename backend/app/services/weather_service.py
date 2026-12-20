import httpx
from typing import List, Optional
from app.models import WeatherData, WeatherAlert, ForecastDay

WMO_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow fall",
    73: "Moderate snow fall",
    75: "Heavy snow fall",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
}

def _build_alerts(
    temp_c: float,
    feels_like_c: float,
    humidity: int,
    aqi: Optional[int],
    forecast: List[ForecastDay],
) -> List[WeatherAlert]:
    alerts: List[WeatherAlert] = []
    if temp_c <= -10 or feels_like_c <= -15:
        alerts.append(
            WeatherAlert(
                level="emergency",
                title="Extreme Cold Weather Alert",
                message="Severe cold conditions detected. Limit outdoor exposure, wear insulated layers, and watch for signs of hypothermia or frostbite.",
            )
        )
    elif temp_c <= 0 or feels_like_c <= -2:
        alerts.append(
            WeatherAlert(
                level="warning",
                title="Freezing Temperature Advisory",
                message="Sub-zero temperatures or wind chill. Protect extremities and keep indoor air comfortably humidified.",
            )
        )

    if len(forecast) >= 2:
        drop = round(forecast[0].temp_max_c - forecast[1].temp_min_c, 1)
        if drop >= 8.0:
            alerts.append(
                WeatherAlert(
                    level="warning",
                    title="Sudden Temperature Drop Alert",
                    message=f"A {drop}°C temperature drop is expected over the next 24–48 hours. Wear warm layers and limit prolonged cold exposure.",
                )
            )

    if aqi is not None and aqi >= 100:
        alerts.append(
            WeatherAlert(
                level="warning" if aqi < 150 else "emergency",
                title=f"Poor Air Quality Alert (AQI {aqi})",
                message="Air quality is elevated. Sensitive groups should limit strenuous outdoor exertion and consider a well-fitting mask outdoors.",
            )
        )

    if humidity >= 85:
        alerts.append(
            WeatherAlert(
                level="info",
                title="High Humidity Notification",
                message="High humidity can feel colder and trigger mold or respiratory irritation indoors. Ensure good ventilation.",
            )
        )
    elif temp_c <= 12 and humidity < 35:
        alerts.append(
            WeatherAlert(
                level="info",
                title="Cold & Dry Air Notice",
                message="Low humidity and cool air can dry out airways and skin. Stay hydrated and consider a humidifier.",
            )
        )

    return alerts

async def get_weather_for_location(
    location: str, lat: Optional[float] = None, lon: Optional[float] = None
) -> WeatherData:
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resolved_name = location
            if lat is None or lon is None:
                candidates = [location.strip()]
                if "," in location:
                    parts = [p.strip() for p in location.split(",") if p.strip()]
                    candidates.extend(reversed(parts))

                place = None
                for query in candidates:
                    geo_resp = await client.get(
                        "https://geocoding-api.open-meteo.com/v1/search",
                        params={"name": query, "count": 1, "language": "en", "format": "json"},
                    )
                    geo_resp.raise_for_status()
                    results = geo_resp.json().get("results") or []
                    if results:
                        place = results[0]
                        break

                if not place:
                    raise ValueError(f"Location '{location}' not found")
                lat, lon = place["latitude"], place["longitude"]
                resolved_name = f"{place['name']}, {place.get('country', '')}".strip(", ")
            else:
                resolved_name = f"Live Location ({lat:.2f}, {lon:.2f})"

            w_resp = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
                    "daily": "temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,weather_code",
                    "forecast_days": 3,
                },
            )
            w_resp.raise_for_status()
            w_json = w_resp.json()
            cur = w_json["current"]
            temp_c = round(float(cur["temperature_2m"]), 1)
            feels_like_c = round(float(cur["apparent_temperature"]), 1)
            humidity = int(cur["relative_humidity_2m"])
            wind_kph = round(float(cur["wind_speed_10m"]), 1)
            condition = WMO_CODES.get(int(cur.get("weather_code", 0)), "Clear")

            daily = w_json.get("daily", {})
            dates = daily.get("time", [])
            forecast: List[ForecastDay] = []
            for i, d in enumerate(dates):
                forecast.append(
                    ForecastDay(
                        date=d,
                        temp_min_c=round(float(daily["temperature_2m_min"][i]), 1),
                        temp_max_c=round(float(daily["temperature_2m_max"][i]), 1),
                        humidity_mean=int(daily["relative_humidity_2m_mean"][i]),
                        condition=WMO_CODES.get(int(daily["weather_code"][i]), "Clear"),
                    )
                )

            aqi: Optional[int] = None
            try:
                aq_resp = await client.get(
                    "https://air-quality-api.open-meteo.com/v1/air-quality",
                    params={"latitude": lat, "longitude": lon, "current": "us_aqi"},
                )
                if aq_resp.status_code == 200:
                    aqi_val = aq_resp.json().get("current", {}).get("us_aqi")
                    if aqi_val is not None:
                        aqi = int(aqi_val)
            except Exception:
                pass

            alerts = _build_alerts(temp_c, feels_like_c, humidity, aqi, forecast)
            return WeatherData(
                location=resolved_name,
                lat=lat,
                lon=lon,
                temperature_c=temp_c,
                feels_like_c=feels_like_c,
                humidity=humidity,
                condition=condition,
                wind_kph=wind_kph,
                aqi=aqi,
                alert=alerts[0] if alerts else None,
                alerts=alerts,
                forecast_72h=forecast,
            )
    except Exception:
        demo_forecast = [
            ForecastDay(date="Today", temp_min_c=-1.0, temp_max_c=5.0, humidity_mean=42, condition="Partly cloudy"),
            ForecastDay(date="Tomorrow", temp_min_c=-6.0, temp_max_c=1.0, humidity_mean=35, condition="Light snow"),
            ForecastDay(date="Day 3", temp_min_c=-4.0, temp_max_c=3.0, humidity_mean=40, condition="Clear sky"),
        ]
        alerts = _build_alerts(-2.0, -5.5, 38, 65, demo_forecast)
        return WeatherData(
            location=location,
            temperature_c=-2.0,
            feels_like_c=-5.5,
            humidity=38,
            condition="Light Snow (Demo)",
            wind_kph=14.0,
            aqi=65,
            alert=alerts[0] if alerts else None,
            alerts=alerts,
            forecast_72h=demo_forecast,
        )
