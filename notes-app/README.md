# Notes (anonymous period health app)

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. Vercel > Add New Project > import the repository.
3. Project > Storage > add Upstash Redis (free plan) and connect it.
4. Settings > Environment Variables: DOCTOR_KEY, AI_API_URL, AI_API_KEY, AI_MODEL (see .env.example).
5. Redeploy. Doctor and moderator page: /doctor

## Run locally
Copy .env.example to .env.local, fill it, then: npm install && npm run dev
Logic tests: npm test

## Be honest in the pitch
- No name, email, phone or location is asked. Do not claim "impossible to trace": hosting providers can see IP addresses.
- Tracker data stays on the phone, encrypted. A short numeric PIN can still be guessed by a skilled person with the phone's data.
- Chat messages go to the AI provider. Doctor questions and posts are stored in Upstash.
- The fake PIN hides the app from a casual look, not from an expert.
- Say "female doctor" only once a real, verified doctor holds the key.

## Before real users
- A doctor should review lib/symptoms.js, the AI prompt and the Family page.
- Fill lib/clinics.js with checked clinics only.
- Someone must moderate posts daily.
- The urgent-word filter is basic and will miss things.

## Pages
- `/` the app (looks like Notes)
- `/about.html` showcase page for judges (from your design, in English)
- `/doctor` doctor and moderator page
