# Healthcare API Assessment

This project connects to the DemoMed Healthcare API to fetch and analyze patient data.

## Objective
The goal was to:
- Retrieve all patient records from the API
- Handle pagination, rate limits, and intermittent errors
- Calculate a **risk score** for each patient based on:
  - Blood pressure
  - Temperature
  - Age
- Identify:
  - High-risk patients (score ≥ 4)
  - Patients with fever (≥ 99.6°F)
  - Data quality issues (missing/invalid info)

##  Tech Stack
- Node.js
- Axios (for API calls)
- Retry logic for failures
- JSON output submission to `/submit-assessment`

## How It Works
1. Fetches all patients from the API (`/api/patients`)
2. Cleans and validates data
3. Calculates scores using given criteria
4. Submits the results via POST request

## Run the Project
```bash
npm install
node index.js
```
