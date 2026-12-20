import json
import boto3
from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
from app.config import settings
from app.models import (
    HealthAssessmentRequest,
    HealthAssessmentResponse,
    ChatRequest,
    ChatResponse,
    PredictiveRiskResponse,
    WeatherData,
    DigitalTwinRequest,
    DigitalTwinResponse,
    TwinParameter,
    MealPlanRequest,
    MealPlanResponse,
    DayMealPlan,
)

SAFETY_DISCLAIMER = (
    "This guidance is for general winter wellness and informational purposes only. "
    "It is not a medical diagnosis, clinical risk score, or prescription. "
    "Always consult a qualified healthcare professional for medical advice."
)

EMERGENCY_KEYWORDS = [
    "severe breathing",
    "can't breathe",
    "cannot breathe",
    "difficulty breathing",
    "chest pain",
    "blue lips",
    "unconscious",
    "மூச்சுத் திணறல்",
    "सांस लेने में",
]

def _get_bedrock_client():
    return boto3.client("bedrock-runtime", region_name=settings.AWS_REGION)

def _fallback_assessment(req: HealthAssessmentRequest) -> HealthAssessmentResponse:
    cold_score = 0
    if req.temperature_c <= 0:
        cold_score += 2
    elif req.temperature_c <= 10:
        cold_score += 1
    if req.humidity < 35 or req.humidity > 80:
        cold_score += 1
    if len(req.symptoms) >= 2:
        cold_score += 2
    elif len(req.symptoms) == 1:
        cold_score += 1
    if len(req.risk_factors) >= 1:
        cold_score += 1

    guidance_level = "Elevated" if cold_score >= 4 else "Moderate" if cold_score >= 2 else "Low"
    precautions = [
        f"Dress in warm, breathable layers suitable for {req.temperature_c}°C ({req.weather_condition}).",
        "Cover your nose and mouth with a scarf outdoors to warm inhaled air.",
    ]
    if req.humidity < 40:
        precautions.append("Indoor heating can dry out airways; consider using a clean humidifier.")
    if req.temperature_c <= 0:
        precautions.append("Limit prolonged outdoor exposure and wear insulated gloves and footwear.")

    return HealthAssessmentResponse(
        guidance_level=guidance_level,
        summary=(
            f"Based on {req.temperature_c}°C, {req.humidity}% humidity ({req.weather_condition}), "
            f"{len(req.symptoms)} reported symptom(s), and {len(req.risk_factors)} risk factor(s), "
            f"your general winter wellness attention level is {guidance_level}."
        ),
        weather_precautions=precautions,
        hydration_advice=(
            f"At {req.humidity}% humidity and {req.temperature_c}°C, cold air still causes fluid loss through breathing. "
            "Aim for regular warm fluids such as water, herbal tea, or clear broths throughout the day."
        ),
        food_suggestions=[
            "Warm vegetable or lentil soups with ginger, garlic, and turmeric",
            "Vitamin C-rich seasonal fruits (oranges, kiwi, amla, bell peppers)",
            "Warm oatmeal with nuts, seeds, and cinnamon for sustained energy",
            "Steamed greens and zinc-rich foods (pumpkin seeds, chickpeas)",
        ],
        seek_medical_attention=[
            "Difficulty breathing, shortness of breath, or persistent chest pain",
            "High or persistent fever, confusion, or severe dizziness",
            "Symptoms that worsen after several days or fail to improve",
        ],
        disclaimer=SAFETY_DISCLAIMER,
        generated_by="local-fallback",
    )

def generate_health_assessment(req: HealthAssessmentRequest) -> HealthAssessmentResponse:
    if settings.USE_MOCK_AWS:
        return _fallback_assessment(req)

    prompt = (
        "You are WinterCare AI, a helpful winter wellness assistant. "
        "STRICT SAFETY RULES: Do NOT provide a medical diagnosis, do NOT calculate or claim a clinical risk score, "
        "and do NOT recommend specific medications or dosages. "
        "Return ONLY valid JSON with keys: guidance_level ('Low'|'Moderate'|'Elevated'), summary, "
        "weather_precautions (list), hydration_advice, food_suggestions (list), seek_medical_attention (list).\n\n"
        f"Location: {req.location}, Temp: {req.temperature_c}°C, Humidity: {req.humidity}%, "
        f"Condition: {req.weather_condition}, Symptoms: {req.symptoms}, Risk Factors: {req.risk_factors}"
    )
    try:
        client = _get_bedrock_client()
        body = json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 700,
            "temperature": 0.3,
            "messages": [{"role": "user", "content": prompt}],
        })
        response = client.invoke_model(
            modelId=settings.BEDROCK_MODEL_ID,
            body=body,
            contentType="application/json",
            accept="application/json",
        )
        text = json.loads(response["body"].read())["content"][0]["text"]
        parsed = json.loads(text[text.find("{"):text.rfind("}") + 1])
        return HealthAssessmentResponse(
            guidance_level=parsed.get("guidance_level", "Moderate"),
            summary=parsed.get("summary", ""),
            weather_precautions=parsed.get("weather_precautions", []),
            hydration_advice=parsed.get("hydration_advice", ""),
            food_suggestions=parsed.get("food_suggestions", []),
            seek_medical_attention=parsed.get("seek_medical_attention", []),
            disclaimer=SAFETY_DISCLAIMER,
            generated_by=f"aws-bedrock:{settings.BEDROCK_MODEL_ID}",
        )
    except (BotoCoreError, ClientError, NoCredentialsError, Exception):
        return _fallback_assessment(req)

def generate_predictive_risk(weather: WeatherData, risk_factors: list[str], symptoms: list[str]) -> PredictiveRiskResponse:
    forecast = weather.forecast_72h
    temp_drop = 0.0
    if len(forecast) >= 2:
        mins = [d.temp_min_c for d in forecast]
        temp_drop = round(max(forecast[0].temp_max_c - min(mins[1:]), 0.0), 1)

    has_resp_risk = any("asthma" in r.lower() or "respiratory" in r.lower() for r in risk_factors)
    resp_trigger = (temp_drop >= 6.0) or (weather.temperature_c <= 5.0) or (weather.humidity < 35) or ((weather.aqi or 0) >= 100)

    if temp_drop >= 8.0 or (has_resp_risk and resp_trigger):
        level = "Elevated"
        headline = "Temperatures or air conditions over the next 24–72 hours may aggravate cold-air sensitivity."
    elif temp_drop >= 4.0 or resp_trigger:
        level = "Moderate"
        headline = "Noticeable temperature or humidity shifts are expected in the next 24–72 hours."
    else:
        level = "Low"
        headline = "Forecasted 24–72 hour conditions appear relatively stable."

    recs = [
        "Avoid prolonged exposure to cold air during early morning and late night hours.",
        "Wear layered, wind-resistant clothing and cover your nose/mouth outdoors.",
    ]
    if has_resp_risk:
        recs.append("Carry your clinician-prescribed medication/inhaler if applicable and monitor your symptoms.")
    if (weather.aqi or 0) >= 100:
        recs.append(f"Air quality is elevated (AQI {weather.aqi}); limit strenuous outdoor activity.")
    if len(symptoms) > 0:
        recs.append("Track your current symptoms daily and seek medical care if they worsen.")

    return PredictiveRiskResponse(
        advisory_level=level,
        headline=headline,
        temp_drop_c=temp_drop,
        respiratory_trigger_detected=resp_trigger,
        recommendations=recs,
        forecast_summary=forecast,
        disclaimer=SAFETY_DISCLAIMER,
    )

def generate_digital_twin(req: DigitalTwinRequest) -> DigitalTwinResponse:
    weather_sens = "Elevated" if (req.temperature_c <= 5 or req.age_group in ["65+"] or len(req.health_conditions) >= 2) else "Moderate" if req.temperature_c <= 15 else "Low"
    hyd_status = "Needs improvement" if "low" in req.hydration_habits.lower() or "1-3" in req.hydration_habits.lower() else "Good"
    resp_status = "Monitor symptoms" if (len(req.previous_symptoms) > 0 or any("asthma" in c.lower() or "respiratory" in c.lower() for c in req.health_conditions)) else "Stable"
    nutr_status = "Good" if req.daily_activity in ["Moderate", "Active"] else "Fair — add warm seasonal produce"
    overall = "Elevated attention" if weather_sens == "Elevated" or resp_status == "Monitor symptoms" else "Moderate attention"

    rows = [
        TwinParameter(parameter="Weather sensitivity", status=weather_sens, note=f"Based on {req.temperature_c}°C & {req.age_group} age group"),
        TwinParameter(parameter="Hydration habits", status=hyd_status, note=req.hydration_habits),
        TwinParameter(parameter="Respiratory wellness", status=resp_status, note=f"{len(req.previous_symptoms)} recent symptom(s) logged"),
        TwinParameter(parameter="Nutrition & activity", status=nutr_status, note=f"{req.food_preference} • {req.daily_activity} activity"),
        TwinParameter(parameter="Overall wellness guidance", status=overall, note="General winter wellness summary"),
    ]
    return DigitalTwinResponse(
        profile_rows=rows,
        overall_guidance=overall,
        disclaimer="This Winter Wellness Profile provides general wellness guidance only and is not a clinically validated digital twin or medical assessment.",
    )

def generate_meal_plan(req: MealPlanRequest) -> MealPlanResponse:
    veg = req.diet_preference.lower() == "vegetarian"
    dairy_free = any("dairy" in a.lower() or "milk" in a.lower() for a in req.allergies)
    nut_free = any("nut" in a.lower() for a in req.allergies)

    days = ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
    veg_plan = [
        ("Vegetable oats with ginger", "Rice + spinach dal + cucumber", "Warm ginger-tulsi herbal tea", "Vegetable soup + 2 chapatis"),
        ("Ragi porridge" + ("" if dairy_free else " with warm milk"), "Millet khichdi + roasted carrots", "Roasted chickpeas + lemon tea", "Palak paneer/tofu + multigrain roti"),
        ("Poha with peas & turmeric", "Rajma + brown rice + salad", "Warm turmeric-pepper broth", "Lentil soup + stir-fried greens"),
        ("Idli + hot sambar", "Vegetable pulao + boondi raita" if not dairy_free else "Vegetable pulao +mint chutney", "Steamed sweet potato + herbal tea", "Tomato-garlic soup + chapati"),
        ("Dalia (broken wheat) upma", "Chana masala + jeera rice", "Seasonal orange/amla + warm water", "Mixed veg stew + whole wheat bread"),
        ("Moong dal chilla + mint chutney", "Sambar rice + sautéed beans", "Cinnamon-ginger tea", "Pumpkin soup + 2 phulkas"),
        ("Warm spiced oatmeal" + ("" if nut_free else " with seeds"), "Dal tadka + roti + steamed broccoli", "Warm lemon-honey water", "Clear vegetable noodle soup"),
    ]
    nonveg_plan = [
        ("Vegetable omelette + whole-grain toast", "Rice + chicken/lentil curry + greens", "Warm ginger herbal tea", "Clear chicken/veg soup + chapati"),
        ("Oatmeal with seeds", "Grilled fish/tofu + quinoa + carrots", "Boiled egg + green tea", "Spinach dal + 2 rotis"),
        ("Egg bhurji + multigrain paratha", "Chicken & vegetable stew + rice", "Warm turmeric broth", "Roasted veggies + lentil soup"),
        ("Idli + sambar + boiled egg", "Fish curry + steamed rice + beans", "Herbal tea + roasted chana", "Vegetable soup + chapati"),
        ("Poha with peanuts" if not nut_free else "Poha with peas", "Egg curry + brown rice + salad", "Seasonal citrus fruit + warm water", "Grilled chicken/paneer + sautéed greens"),
        ("Moong dal chilla", "Mutton/chicken broth + millet", "Ginger-tulsi tea", "Tomato soup + 2 phulkas"),
        ("Warm spiced porridge", "Dal + rice + baked fish/veg", "Warm lemon-honey water", "Mixed veg & chicken clear soup"),
    ]

    chosen = veg_plan if veg else nonveg_plan
    plan = [
        DayMealPlan(day=days[i], breakfast=chosen[i][0], lunch=chosen[i][1], evening=chosen[i][2], dinner=chosen[i][3])
        for i in range(7)
    ]
    return MealPlanResponse(
        plan=plan,
        seasonal_produce=["Spinach & fenugreek", "Carrots & sweet potato", "Oranges, kiwi & amla", "Ginger, garlic & turmeric"],
        generated_by="wintercare-nutrition-planner",
    )

def generate_chat_reply(req: ChatRequest) -> ChatResponse:
    msg_lower = req.message.lower()
    emergency_detected = any(k in msg_lower for k in EMERGENCY_KEYWORDS)

    if emergency_detected:
        return ChatResponse(
            reply=(
                "⚠️ If you or someone nearby is experiencing severe breathing difficulty, chest pain, or blue lips, "
                "please seek immediate emergency medical care (call your local emergency number such as 112 / 108 / 911 "
                "or go to the nearest hospital emergency department) rather than continuing chatbot troubleshooting."
            ),
            language=req.language,
            emergency_detected=True,
            disclaimer=SAFETY_DISCLAIMER,
            generated_by="safety-guardrail",
        )

    if not settings.USE_MOCK_AWS:
        try:
            client = _get_bedrock_client()
            context = ""
            if req.location or req.temperature_c is not None:
                context = f"Weather context: {req.location or 'Unknown'}, {req.temperature_c}°C, {req.humidity}% humidity. "
            system_prompt = (
                f"You are WinterCare AI, a multilingual winter health and wellness assistant. "
                f"Respond ONLY in {req.language}. "
                "Provide simple, practical winter wellness tips (layering, hydration, nutrition, indoor air, when to see a doctor). "
                "NEVER diagnose conditions, NEVER prescribe medicines or dosages, and always advise consulting a clinician for persistent or severe symptoms."
            )
            body = json.dumps({
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 500,
                "temperature": 0.4,
                "system": system_prompt,
                "messages": [{"role": "user", "content": f"{context}{req.message}"}],
            })
            response = client.invoke_model(
                modelId=settings.BEDROCK_MODEL_ID,
                body=body,
                contentType="application/json",
                accept="application/json",
            )
            reply_text = json.loads(response["body"].read())["content"][0]["text"].strip()
            return ChatResponse(
                reply=reply_text,
                language=req.language,
                emergency_detected=False,
                disclaimer=SAFETY_DISCLAIMER,
                generated_by=f"aws-bedrock:{settings.BEDROCK_MODEL_ID}",
            )
        except (BotoCoreError, ClientError, NoCredentialsError, Exception):
            pass

    lang_fallbacks = {
        "Tamil": (
            "குளிர்காலத்தில் இருமல் அல்லது சளி இருந்தால், வெதுவெதுப்பான நீர், மூலிகை தேநீர் குடிக்கவும், "
            "ஓய்வு எடுக்கவும், மற்றும் குளிர்ந்த காற்றில் நீண்ட நேரம் செல்வதை தவிர்க்கவும். "
            "அதிக காய்ச்சல், மூச்சுத் திணறல் அல்லது அறிகுறிகள் அதிகரித்தால் உடனடியாக மருத்துவரை அணுகவும்."
        ),
        "Hindi": (
            "सर्दियों में खांसी या जुकाम होने पर गुनगुना पानी और हर्बल चाय पिएं, आराम करें, और ठंडी हवा से बचें। "
            "यदि तेज बुखार, सांस लेने में कठिनाई या लक्षण बढ़ें, तो तुरंत डॉक्टर से संपर्क करें।"
        ),
        "Telugu": (
            "శీతాకాలంలో దగ్గు లేదా జలుబు ఉంటే గోరువెచ్చని నీరు, హెర్బల్ టీ తాగండి, విశ్రాంతి తీసుకోండి మరియు చల్లని గాలిని నివారించండి. "
            "అధిక జ్వరం లేదా శ్వాస తీసుకోవడంలో ఇబ్బంది ఉంటే వెంటనే వైద్యుడిని సంప్రదించండి."
        ),
        "Malayalam": (
            "തണുപ്പുകാലത്ത് ചുമയോ ജലദോഷമോ ഉണ്ടെങ്കിൽ ചൂടുവെള്ളം, ഹെർബൽ ടീ എന്നിവ കുടിക്കുകയും വിശ്രമിക്കുകയും ചെയ്യുക. "
            "കടുത്ത പനി, ശ്വാസതടസ്സം എന്നിവ ഉണ്ടായാൽ ഉടൻ ഡോക്ടറെ കാണുക."
        ),
        "Kannada": (
            "ಚಳಿಗಾಲದಲ್ಲಿ ಕೆಮ್ಮು ಅಥವಾ ಶೀತವಿದ್ದರೆ ಬೆಚ್ಚಗಿನ ನೀರು, ಹರ್ಬಲ್ ಟೀ ಕುಡಿಯಿರಿ ಮತ್ತು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ. "
            "ಹೆಚ್ಚಿನ ಜ್ವರ ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಇದ್ದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ."
        ),
    }

    reply = lang_fallbacks.get(
        req.language,
        "For mild winter cold or cough symptoms, rest, drink warm fluids (water, herbal tea, broth), "
        "and keep indoor air comfortably humidified. Seek prompt medical care if you develop high fever, "
        "shortness of breath, chest pain, or worsening symptoms.",
    )
    return ChatResponse(
        reply=reply,
        language=req.language,
        emergency_detected=False,
        disclaimer=SAFETY_DISCLAIMER,
        generated_by="local-fallback",
    )
