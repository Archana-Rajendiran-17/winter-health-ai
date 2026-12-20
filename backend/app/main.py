from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
try:
    from mangum import Mangum
except ImportError:
    Mangum = None
from typing import List

from app.models import (
    WeatherData,
    HealthAssessmentRequest,
    HealthAssessmentResponse,
    ChatRequest,
    ChatResponse,
    ReminderCreate,
    ReminderItem,
    PredictiveRiskRequest,
    PredictiveRiskResponse,
    DigitalTwinRequest,
    DigitalTwinResponse,
    MealPlanRequest,
    MealPlanResponse,
)
from app.services.weather_service import get_weather_for_location
from app.services.bedrock_service import (
    generate_health_assessment,
    generate_chat_reply,
    generate_predictive_risk,
    generate_digital_twin,
    generate_meal_plan,
)
from app.services.dynamo_service import (
    list_reminders,
    create_reminder,
    toggle_reminder,
    delete_reminder,
)

app = FastAPI(title="WinterCare AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "WinterCare AI"}

@app.get("/api/weather", response_model=WeatherData)
async def get_weather(
    location: str = Query("New York", min_length=1),
    lat: float | None = Query(None),
    lon: float | None = Query(None),
):
    return await get_weather_for_location(location, lat=lat, lon=lon)

@app.post("/api/assess", response_model=HealthAssessmentResponse)
def assess_winter_health(req: HealthAssessmentRequest):
    return generate_health_assessment(req)

@app.post("/api/predict-risk", response_model=PredictiveRiskResponse)
async def predict_winter_risk(req: PredictiveRiskRequest):
    weather = await get_weather_for_location(req.location, lat=req.lat, lon=req.lon)
    return generate_predictive_risk(weather, req.risk_factors, req.symptoms)

@app.post("/api/digital-twin", response_model=DigitalTwinResponse)
def build_digital_twin(req: DigitalTwinRequest):
    return generate_digital_twin(req)

@app.post("/api/meal-plan", response_model=MealPlanResponse)
def build_meal_plan(req: MealPlanRequest):
    return generate_meal_plan(req)

_GUARDIAN_HISTORY: List[dict] = [
    {
        "id": "g-1",
        "timestamp": "2026-12-19T06:00:00Z",
        "trigger": "Scheduled 6h Lambda Weather Check",
        "weather_change": "Morning temperature dropped to 2.0°C with 34% humidity",
        "recommendation": "Wear a wind-resistant outer layer, stay hydrated with warm fluids, and keep indoor humidity comfortable.",
        "status": "Delivered",
    }
]

@app.get("/api/guardian/history")
def get_guardian_history():
    return _GUARDIAN_HISTORY

@app.post("/api/guardian/run")
async def run_proactive_guardian(req: PredictiveRiskRequest):
    weather = await get_weather_for_location(req.location, lat=req.lat, lon=req.lon)
    pred = generate_predictive_risk(weather, req.risk_factors, req.symptoms)
    entry = {
        "id": f"g-{len(_GUARDIAN_HISTORY) + 1}",
        "timestamp": "Just now",
        "trigger": f"Proactive Guardian Check ({weather.location})",
        "weather_change": f"{weather.temperature_c}°C, {weather.humidity}% RH • 72h max drop: {pred.temp_drop_c}°C",
        "recommendation": pred.recommendations[0] if pred.recommendations else pred.headline,
        "advisory_level": pred.advisory_level,
        "status": "Delivered",
    }
    _GUARDIAN_HISTORY.insert(0, entry)
    return entry

@app.get("/api/analytics")
def get_wellness_analytics():
    reminders = list_reminders()
    total = len(reminders)
    done = sum(1 for r in reminders if r.completed)
    completion_pct = round((done / total) * 100) if total else 80
    return {
        "summary": {
            "hydration_goal_pct": 75,
            "symptom_entries": 3,
            "reminders_completed_pct": completion_pct or 80,
            "weather_alerts_received": 2,
        },
        "weekly_series": [
            {"day": "Mon", "hydration_pct": 70, "symptoms": 1, "temp_c": 6},
            {"day": "Tue", "hydration_pct": 85, "symptoms": 0, "temp_c": 5},
            {"day": "Wed", "hydration_pct": 60, "symptoms": 1, "temp_c": 2},
            {"day": "Thu", "hydration_pct": 90, "symptoms": 0, "temp_c": 1},
            {"day": "Fri", "hydration_pct": 75, "symptoms": 1, "temp_c": -1},
            {"day": "Sat", "hydration_pct": 80, "symptoms": 0, "temp_c": 0},
            {"day": "Sun", "hydration_pct": 75, "symptoms": 0, "temp_c": 2},
        ],
    }

@app.post("/api/chat", response_model=ChatResponse)
def chat_winter_health(req: ChatRequest):
    return generate_chat_reply(req)

@app.get("/api/reminders", response_model=List[ReminderItem])
def get_reminders(user_id: str = "default-user"):
    return list_reminders(user_id)

@app.post("/api/reminders", response_model=ReminderItem)
def add_reminder(payload: ReminderCreate):
    return create_reminder(payload)

@app.patch("/api/reminders/{reminder_id}/toggle", response_model=ReminderItem)
def toggle_reminder_status(reminder_id: str, user_id: str = "default-user"):
    updated = toggle_reminder(reminder_id, user_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return updated

@app.delete("/api/reminders/{reminder_id}")
def remove_reminder(reminder_id: str, user_id: str = "default-user"):
    deleted = delete_reminder(reminder_id, user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {"deleted": True}

@app.get("/api/symptoms-info")
def get_respiratory_info():
    return {
        "disclaimer": "Educational information only. Not a substitute for professional medical advice.",
        "topics": [
            {
                "name": "Common Cold",
                "typical_signs": ["Runny or stuffy nose", "Mild sore throat", "Sneezing", "Mild fatigue"],
                "self_care": ["Rest and warm fluids", "Saline nasal spray", "Clean cool-mist humidifier"],
                "when_to_seek_care": ["Symptoms lasting > 10 days", "High fever", "Severe sinus pain"],
            },
            {
                "name": "Winter Cough & Dry Air Irritation",
                "typical_signs": ["Dry, tickly cough", "Throat irritation", "Worse in heated indoor air"],
                "self_care": ["Stay hydrated with warm water/tea", "Honey (for adults & children > 1 year)", "Keep indoor humidity 40-50%"],
                "when_to_seek_care": ["Shortness of breath", "Wheezing", "Coughing up blood or persistent fever"],
            },
            {
                "name": "Cold-Weather Respiratory Flare-ups",
                "typical_signs": ["Chest tightness in cold air", "Wheezing", "Shortness of breath outdoors"],
                "self_care": ["Wear a scarf over nose/mouth to warm air", "Follow your clinician's prescribed asthma/respiratory plan"],
                "when_to_seek_care": ["Difficulty speaking in full sentences", "Blue lips/fingernails", "Reliever inhaler not helping"],
            },
        ],
    }

# AWS Lambda handler via Mangum
handler = Mangum(app) if Mangum else None
