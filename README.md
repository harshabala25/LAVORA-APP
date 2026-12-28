# Car Inspector

A mobile-first web app that guides a used-car buyer through a visual inspection and helps decide whether to buy, negotiate or walk away.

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
| Planned hosting | AWS Amplify, EC2, CloudFront, RDS, S3 |

## Progress
- [ ] Skeleton
- [ ] Photo upload and camera
- [ ] AI diagnosis
- [ ] Guided checklist
- [ ] Report card and verdict
- [ ] Saved inspections
- [ ] Recalls and complaints
- [ ] AWS deployment

## Run locally
Setup commands will be added once the skeleton is built. You will need Node.js, Python, Git and a Gemini API key in a `.env` file (never commit it).

## Limitations
- It judges only what is visible in a photo. It cannot tell you a car is safe.
- Repair costs are AI estimates.
- Recalls shown are for the model, not your specific car. Check the VIN at https://www.nhtsa.gov/recalls.
- Get a mechanic's inspection before buying.
- Do not photograph license plates, VINs, faces or paperwork.