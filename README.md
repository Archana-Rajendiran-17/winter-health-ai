# WinterCare AI

An AI-powered winter health and wellness platform that combines live weather conditions with user-reported symptoms and risk factors to provide general winter health guidance, weather precautions, hydration advice, winter food suggestions, and care-seeking guidance.

> **Safety Notice:** WinterCare AI provides general wellness and informational guidance only. It does not provide medical diagnoses, clinical risk scores, or medication prescriptions.

## Architecture
- **Frontend:** React + Vite + Tailwind CSS (`frontend/`)
- **Backend:** Python + FastAPI + Mangum (`backend/`)
- **AWS Services:** Amazon Bedrock (AI guidance & chat), AWS Lambda + Amazon API Gateway (serverless API), Amazon DynamoDB (medicine & hydration reminders)
- **Weather API:** Open-Meteo (default, no key required) or OpenWeatherMap (`OPENWEATHER_API_KEY`)

## Local Development

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

## AWS Deployment (SAM)
1. Configure AWS CLI (`aws configure`) with your AWS account credentials and ensure Amazon Bedrock model access is enabled in your target region.
2. Build and deploy:
```powershell
cd infrastructure
sam build
sam deploy --guided
```
3. Set `VITE_API_BASE_URL` in `frontend/.env` to the deployed API Gateway URL and build/host the frontend (e.g., on Amazon S3 + CloudFront).
