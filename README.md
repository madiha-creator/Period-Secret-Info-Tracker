# Notes (anonymous period health app)
# Period Secret Info Tracker

A private period and health helper for girls who feel they cannot ask anyone. No name, no email, no phone number, no photo, no location. In the app it looks like a plain notes app called **Notes**.

**Live app:** https://period-secret-info-tracker.vercel.app/

> This app gives general guidance only. It is **not** a doctor and does not diagnose anything. If you are worried, tell a trusted adult and see a doctor.

---

## The problem

- A late period can make a girl panic, and she often has no one to ask.
- Searching online for PCOS, discharge, pain or mood swings brings up frightening results.
- Many girls feel shy telling their mother and scared to visit a doctor.
- Many tracker apps ask for a name, email, phone number or location, so leaking that data is a real worry.

## Try it live (for judges and testers)

1. Open the live app and choose two different 6-digit PINs: your **real PIN** and a **fake PIN**.
2. Scroll to the very bottom, tick **Demo mode (for video)** and press **Load demo data**. The app fills in sample period dates and mood logs and opens the Insights tab.
3. Explore the tabs: **Tracker, Insights, Check, Didi, Doctor, Community, Family, Emergency**.
4. Press **Lock**, then enter the **fake PIN**. You will see a plain "My Diary" page, which is what someone sees if they force you to open the app.
5. Use **Clear tracker** to remove the demo data, or **Delete My All Data** to start over.

Demo data only changes what is stored on your own device.

## Features

### Private by design
- **No sign-up.** On first use the app makes a random guest code (for example `Guest #4821`). There is no account.
- **PIN lock with a fake PIN.** The real PIN opens the app. The fake PIN opens a blank diary. The app locks itself when you leave the tab.
- **Looks like Notes.** The app name and icon are plain on purpose.
- **Delete My All Data.** One button removes your tracker data from the phone and your questions and posts from the server.

### Tracker and Insights
- Save period start dates and a daily log: mood, pain level (None, Mild, Medium, Strong), pain details and medicine.
- **Insights** shows a predicted range for the next period, a chart of your cycle lengths and your own mood pattern for each part of the cycle. With no data yet, it shows a clearly marked example.
- Everything is calculated **on your device**. Tracker data is encrypted with your PIN and stored only on the phone.

### Symptom checker
- Tap only, no typing. Each question says whether to choose one answer or all that apply.
- Warning signs (very heavy bleeding, sudden or unbearable pain, fainting, fever with tummy pain) are marked and trigger an urgent banner.
- The result is split into what was noticed, what can help at home, and when to get help the same day. It guides and never diagnoses.

### Didi, the helper chat
1. **Safety first.** Urgent words get a safety message with emergency numbers.
2. **Research data second.** Common questions (normal cycle length, irregular cycles, late periods, ovulation, luteal phase) are answered from real dataset numbers on the phone. Tag: *Research data*.
3. **AI last.** Anything else goes to an AI model. Tag: *AI generated*. If the AI cannot be reached, the app shows a safe message pointing to the other tabs.

### Ask a doctor and community
- **Ask a doctor:** the doctor sees only the age group and the question, never a name. Answers appear inside the app.
- **Nameless Talk:** an anonymous community with no profiles, no direct messages and no photos. Posts with phone numbers, links, emails or social media names are rejected. Every post is checked by a moderator before it appears, and any post can be reported.
- A protected **/doctor** page lets a doctor or moderator answer questions and approve or remove posts.

### Family and emergency
- **Family:** a short page for mothers and teachers about what a girl needs during her period.
- **Emergency:** Rescue 1122 and Edhi 115 with one-tap calling, and a space for checked clinics in Karachi, Lahore and Islamabad (the list is still being collected).
- **Works offline:** the app shell and tracker keep working with low or no internet.

## What stays where

| Data | Where it lives |
|---|---|
| Period dates, mood, pain, medicine | Only on your phone, encrypted with your PIN |
| Predictions and mood patterns | Calculated on your phone |
| Research-data answers from Didi | Calculated on your phone |
| Questions to Didi that the dataset cannot answer | Sent to the AI provider, no name or account attached |
| Doctor questions and community posts | Saved on the server under a hashed guest ID, so you can delete them |
| IP address | Used briefly (hashed) only to stop spam |

## Data science

Predictions use real cycle data rather than guesses.

- **Dataset:** "Menstrual Cycle Data" on Kaggle by nikitabisht, which credits the original source, Marquette University (https://epublications.marquette.edu/data_nfp/7/). It holds 1,665 cycles from 159 women. Kaggle lists its license as "Unknown", so the raw file is **not** included in this repository. Only summary numbers are kept.
- **Method:** `data-science/train.py` compares four ways to predict the next cycle length on women held out from training, then exports the best one for the app. It uses the woman's own recent cycles, blended with the population average when she has few cycles.
- **Results on 25 held-out women:**

| Method | Average error |
|---|---|
| Population average | 3.06 days |
| Last cycle | 2.94 days |
| Own average (last 6 cycles) | 2.20 days |
| **Own average + population (used by the app)** | **2.19 days** |

  The predicted range contained the real cycle length 83% of the time.
- **Mood patterns** use only the user's own logs. No public dataset was used for mood.

The data comes from women who track fertility signs. It is **not** from teenagers, and the test group is small. Treat the numbers as a guide.

## Tech stack

- **App:** Next.js, React, plain CSS
- **Privacy:** Web Crypto (AES-GCM, key from the PIN with PBKDF2), service worker for offline use
- **Server and storage:** Next.js API routes with Upstash Redis
- **AI:** any OpenAI-compatible chat API (Groq in the live app)
- **Data science:** Python, pandas, NumPy, Matplotlib
- **Tests:** Node.js built-in test runner

## Project structure

```text
app/
  page.js            PIN screen, fake diary, navigation, demo mode
  screens.js         Tracker, Insights, Check, Didi, Doctor, Community, Family, Emergency
  doctor/page.js     Doctor and moderator page
  api/               ask, posts, chat, me, doctor routes
lib/
  vault.js           PIN encryption (on-device)
  predict.js         Next-period range and mood pattern
  symptoms.js        Symptom checker rules
  answers.js         Dataset-first answers for Didi
  safety.js          Urgent-word and contact-info filters
  model.js           Prediction settings written by train.py
  facts.js           Dataset facts written by train.py
  clinics.js         Checked clinic list
data-science/
  train.py           Backtest, model export, charts
  generate_synthetic.py   Simulated data for tests and demos
public/
  manifest.json, sw.js, about.html
test/                Logic tests
```

## Run it locally

You need Node.js 20 or newer and an Upstash Redis database (free plan is enough).

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```
|

Run the logic tests:

```bash
npm test
```

### Retrain the model (optional)

```bash
cd data-science
pip install -r requirements.txt
python generate_synthetic.py      # simulated data, only for testing the code

# with the real dataset downloaded from Kaggle (keep the CSV out of git)
python train.py --real data/FedCycleData071012.csv \
  --id-col ClientID --order-col CycleNumber --length-col LengthofCycle \
  --credit "a Marquette University research dataset (via Kaggle)"
```

This rewrites `lib/model.js` and `lib/facts.js`, which the app reads.

## Honest limits

- **Not a hiding place from experts.** A short numeric PIN can be guessed by a skilled person who has the phone's data, and the fake PIN is meant for a casual look.
- **Not untraceable.** The app asks for no personal details, but hosting providers can still see network addresses, so it should not be called impossible to trace.
- **AI can be wrong.** AI replies are tagged and are never a diagnosis.
- **Clinic list is empty for now.** Only clinics that have been checked will be added.
- **Moderation is manual.** A person must review community posts.
- **Forgotten PIN means lost data.** Tracker data cannot be recovered without the PIN.
- **Medical content needs review.** A doctor should review the symptom rules, the AI instructions and the Family page before wide use.

## Credits

- Cycle data: Marquette University, shared on Kaggle by nikitabisht.
- Built as a hackathon project.
