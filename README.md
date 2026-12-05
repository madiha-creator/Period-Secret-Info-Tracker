# Notes (anonymous period health app)

## Deploy on Vercel
1. Push this folder (the one containing `vercel.json` and `package.json`) to a GitHub repository, then import that repository in Vercel.
2. The root `vercel.json` deploys the Next.js `app` and Python `data-science` services together. The app is public on all paths; Python is internal and reached through the `DATA_SCIENCE_URL` binding. Vercel injects this binding automatically; do not add it as an environment variable.
3. Project > Storage > add Upstash Redis (free plan) and connect it.
4. Settings > Environment Variables: DOCTOR_KEY, AI_API_URL, AI_API_KEY, AI_MODEL (see .env.example).
5. Redeploy. The model lab at `/data-science` calls the public Next.js route `/api/data-science/benchmark`, which privately calls Python `/benchmark`. That endpoint summarizes only `data-science/data/synthetic_cycles.csv`; no user cycle data is sent to Python.
6. Doctor and moderator page: /doctor

## Run locally
Copy .env.example to .env.local and fill it. Run `npm install`, install `data-science/requirements.txt`, then use `vercel dev` to run both services together (requires the Vercel CLI). Logic tests: `npm test`.
Install `data-science/requirements-train.txt` for local model training.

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

## Data science (data-science/)
- Predictions (next period, mood by cycle part) run **on the phone** in `lib/predict.js`. No health data goes to a server.
- `data-science/train.py` runs on a laptop: it backtests four ways to predict cycle length on held-out people, picks the best, and writes `lib/model.js`.
- The shipped `lib/model.js` and `lib/facts.js` are trained on the real Marquette file (1,665 cycles, 159 women), checked on 25 women held out from training. That is a small test group, so say "about 2 days off on average in our test", not more. `generate_synthetic.py` is only for demos and tests.
- The CSV itself is NOT in this zip or repo (license unknown). Keep it only on your laptop; the app does not need it to run.
- To train on real data (recommended): "Menstrual Cycle Data" by nikitabisht on Kaggle, https://www.kaggle.com/datasets/nikitabisht/menstrual-cycle-data . The Kaggle page credits the original source: Marquette University, https://epublications.marquette.edu/data_nfp/7/ . File `FedCycleData071012.csv`, 80 columns, one row per cycle. Kaggle shows its license as "Unknown": credit Marquette, keep the CSV out of the repo (it is in .gitignore), and check the Marquette page for terms.
  Put the file in `data-science/data/` and run:
  `python train.py --real data/FedCycleData071012.csv --id-col ClientID --order-col CycleNumber --length-col LengthofCycle`
  Limits to say out loud: these are cycles of women who tracked fertility signs, not teenagers, and cycle lengths only (no mood data).
- Another option with dates: University of Utah Hive dataset (`--start-col` / `--end-col`), see its README for column names.
- Mood patterns use only the user's own logs; no public dataset was used for mood.
- Setup: `pip install -r requirements-train.txt`, then `python generate_synthetic.py` and `python train.py` inside `data-science/`.

## Pages
- `/` the app (looks like Notes)
- `/about.html` showcase page for judges (from your design, in English)
- `/doctor` doctor and moderator page

## Didi answers: dataset first, AI second
- `lib/answers.js` answers common questions (normal cycle length, irregular, late, ovulation, luteal phase) from `lib/facts.js`, on the phone. Tag: "Research data".
- Anything else goes to the AI (Groq etc., via `/api/chat`). Tag: "AI generated". If the AI is down, a safe fallback message points to the Check, Doctor and Emergency tabs.
- `facts.js` is empty until you train on the real file. Pass the credit text, for example:
  `python train.py --real data/FedCycleData071012.csv --id-col ClientID --order-col CycleNumber --length-col LengthofCycle --credit "a Marquette University research dataset (via Kaggle)"`
- Urgent words ("faint", "every hour"...) always get the safety message first.
