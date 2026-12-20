import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    APP_NAME: str = "WinterCare AI"
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")
    BEDROCK_MODEL_ID: str = os.getenv("BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0")
    DYNAMODB_TABLE_REMINDERS: str = os.getenv("DYNAMODB_TABLE_REMINDERS", "wintercare_reminders")
    DYNAMODB_TABLE_ASSESSMENTS: str = os.getenv("DYNAMODB_TABLE_ASSESSMENTS", "wintercare_assessments")
    OPENWEATHER_API_KEY: str = os.getenv("OPENWEATHER_API_KEY", "")
    USE_MOCK_AWS: bool = os.getenv("USE_MOCK_AWS", "false").lower() == "true"

settings = Settings()
