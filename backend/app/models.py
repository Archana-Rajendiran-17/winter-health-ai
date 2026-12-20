from typing import List, Optional, Dict
from pydantic import BaseModel, Field

class WeatherAlert(BaseModel):
    level: str  # "info", "warning", "emergency"
    title: str
    message: str

class ForecastDay(BaseModel):
    date: str
    temp_min_c: float
    temp_max_c: float
    humidity_mean: int
    condition: str

class WeatherData(BaseModel):
    location: str
    lat: Optional[float] = None
    lon: Optional[float] = None
    temperature_c: float
    feels_like_c: float
    humidity: int
    condition: str
    wind_kph: float
    aqi: Optional[int] = None
    alert: Optional[WeatherAlert] = None
    alerts: List[WeatherAlert] = []
    forecast_72h: List[ForecastDay] = []

class PredictiveRiskRequest(BaseModel):
    location: str = "New York"
    lat: Optional[float] = None
    lon: Optional[float] = None
    risk_factors: List[str] = []
    symptoms: List[str] = []

class PredictiveRiskResponse(BaseModel):
    advisory_level: str
    headline: str
    temp_drop_c: float
    respiratory_trigger_detected: bool
    recommendations: List[str]
    forecast_summary: List[ForecastDay]
    disclaimer: str

class DigitalTwinRequest(BaseModel):
    age_group: str = "26-45"
    health_conditions: List[str] = []
    previous_symptoms: List[str] = []
    food_preference: str = "Vegetarian"
    daily_activity: str = "Moderate"
    hydration_habits: str = "Moderate (4-6 glasses/day)"
    temperature_c: float = 10.0
    humidity: int = 50

class TwinParameter(BaseModel):
    parameter: str
    status: str
    note: str

class DigitalTwinResponse(BaseModel):
    profile_rows: List[TwinParameter]
    overall_guidance: str
    disclaimer: str

class MealPlanRequest(BaseModel):
    diet_preference: str = "Vegetarian"
    budget_friendly: bool = True
    allergies: List[str] = []
    temperature_c: float = 10.0

class DayMealPlan(BaseModel):
    day: str
    breakfast: str
    lunch: str
    evening: str
    dinner: str

class MealPlanResponse(BaseModel):
    plan: List[DayMealPlan]
    seasonal_produce: List[str]
    generated_by: str

class HealthAssessmentRequest(BaseModel):
    location: str = "New York"
    temperature_c: float
    humidity: int = Field(ge=0, le=100)
    weather_condition: str
    symptoms: List[str] = []
    risk_factors: List[str] = []

class HealthAssessmentResponse(BaseModel):
    guidance_level: str
    summary: str
    weather_precautions: List[str]
    hydration_advice: str
    food_suggestions: List[str]
    seek_medical_attention: List[str]
    disclaimer: str
    generated_by: str

class ChatRequest(BaseModel):
    message: str
    language: str = "English"
    location: Optional[str] = None
    temperature_c: Optional[float] = None
    humidity: Optional[int] = None

class ChatResponse(BaseModel):
    reply: str
    language: str
    emergency_detected: bool = False
    disclaimer: str
    generated_by: str

class ReminderCreate(BaseModel):
    user_id: str = "default-user"
    reminder_type: str
    title: str
    time_of_day: str
    notes: Optional[str] = ""

class ReminderItem(ReminderCreate):
    id: str
    created_at: str
    completed: bool = False
