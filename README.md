# LAVORA

A mobile-first web app that guides a used-car buyer through a visual inspection and helps decide whether to buy, negotiate or walk away.

**Live app:** https://main.d3hcq9n3ycy7xc.amplifyapp.com/

## How it works
1. Add the car and its asking price.
2. Work through eight areas: exterior, interior, engine bay, fluids, tires, brakes, underbody, dashboard.
3. Take a photo, with an optional question.
4. Get a score out of 10, a label, the reason, an estimated repair cost and a next step.
5. See a report card with a verdict: Buy, Negotiate, Walk Away or Incomplete.

## Tech stack
| Part | Tool |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind |
| Backend | Python, FastAPI |
| AI | Gemini |
| Car data | NHTSA recalls and complaints |
| Database | PostgreSQL |
| Hosting | AWS Amplify, EC2, CloudFront, RDS, S3 |
| Logs and secrets | AWS CloudWatch, Secrets Manager |

## Progress
- [x] Skeleton
- [x] Photo upload and camera
- [x] AI diagnosis
- [x] Guided checklist
- [x] Report card and verdict
- [x] Saved inspections
- [x] Recalls and complaints
- [x] UI polish
- [x] AWS deployment

## Run locally
You need Node.js, Python, Git, Docker Desktop and a Gemini API key. These commands are for Windows PowerShell, starting in the project folder.

**First time only**

Create a file named `.env` in the project folder with these lines and your own Gemini key. Git ignores it, so never add it by force.
```
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
DATABASE_URL=postgresql://postgres:local-dev-only@127.0.0.1:5432/car_inspector
```
Photos are saved in `backend/uploads`. On AWS, set `S3_BUCKET` to keep them in a private S3 bucket instead.
Then install everything:
```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
cd ..\frontend
npm install
```

**Every time**, with Docker Desktop open:
```powershell
docker compose up -d
```
```powershell
cd backend
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```
In a second terminal:
```powershell
cd frontend
npm run dev
```
Open http://localhost:5173.

**Tests** (the backend tests need the database running)
```powershell
cd backend
.venv\Scripts\python -m pytest
cd ..\frontend
npm test
```

On the server, the CloudWatch agent uses `deploy/cloudwatch-agent.json` to send the backend's logs to CloudWatch.

## Limitations
- It judges only what is visible in a photo. It cannot tell you a car is safe.
- Repair costs are AI estimates.
- Recalls shown are for the model, not your specific car. Check the VIN at https://www.nhtsa.gov/recalls.
- Get a mechanic's inspection before buying.
- Do not photograph license plates, VINs, faces or paperwork.