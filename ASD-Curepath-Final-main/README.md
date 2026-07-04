# ASD CurePath — Complete System

**AI-Powered Early ASD Diagnosis & Monitoring**  
Full-stack application with React frontend, Flask backend, MongoDB Atlas database, and real trained model integration.

---

## 📁 Project Structure

```
ASD-complete/
├── backend/
│   ├── app.py                  ← Flask REST API (all logic here)
│   ├── requirements.txt
│   ├── .env                    ← MongoDB URI + config
│   ├── start.sh                ← Run backend
│   └── trained_models/         ← ⚠️ PLACE YOUR 8 MODEL FILES HERE
│       ├── behavioral_dnn.h5
│       ├── behavioral_encoder.pkl
│       ├── behavioral_scaler.pkl
│       ├── eye_lstm.h5
│       ├── eye_scaler.pkl
│       ├── fusion_model.h5
│       ├── model_meta.json
│       ├── mri_cnn.h5
│       └── shap_feature_importance.json
│
└── frontend/
    ├── src/
    │   ├── App.js
    │   ├── dataService.js      ← All API calls (no more localStorage!)
    │   └── pages/
    │       ├── Login.js
    │       ├── DoctorDash.js
    │       ├── AdminDash.js
    │       ├── AdminDoctors.js
    │       ├── AdminTherapists.js
    │       ├── PatientsList.js
    │       ├── PatientView.js
    │       ├── NewPatient.js
    │       ├── Analysis.js
    │       ├── TherapistDash.js
    │       ├── ParentForm.js
    │       └── ParentReport.js
    ├── package.json
    └── start.sh
```

---

## ⚡ Setup Instructions

### Step 1 — Place Your Trained Models

Copy all 8 files from your `trained_models/` folder into:
```
ASD-complete/backend/trained_models/
```

The 8 files are:
- `behavioral_dnn.h5` (202 KB)
- `behavioral_encoder.pkl` (2 KB)
- `behavioral_scaler.pkl` (1 KB)
- `eye_lstm.h5` (414 KB)
- `eye_scaler.pkl` (1 KB)
- `fusion_model.h5` (363 KB)
- `model_meta.json` (1 KB)
- `mri_cnn.h5` (114,939 KB)
- `shap_feature_importance.json` (1 KB)

---

### Step 2 — Start the Backend

```bash
cd backend

# Install dependencies
pip install flask flask-cors pymongo dnspython werkzeug numpy opencv-python-headless python-dotenv

# Optional — install TensorFlow to use the real models:
pip install tensorflow

# Start the server
python app.py
```

Backend will start at **http://localhost:5000**

You should see:
```
[OK] MongoDB Atlas connected
[OK] TensorFlow loaded
[OK] Loaded model: behavioral_dnn
[OK] Loaded model: eye_lstm
[OK] Loaded model: mri_cnn
[OK] Loaded model: fusion_model
[OK] DB seeded with default users
```

---

### Step 3 — Start the Frontend

```bash
cd frontend
npm install
npm start
```

Frontend will open at **http://localhost:3000**

---

## 🔐 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@hospital.com | admin123 |
| Doctor | doctor@hospital.com | doctor123 |
| Doctor 2 | rajan@hospital.com | doctor123 |
| Therapist | arjun@hospital.com | therapist123 |
| Therapist | priya@hospital.com | therapist123 |

---

## 🧠 How the AI Analysis Works

### When you click "Run Screening Analysis":

1. **Behavioral DNN** — Runs your `behavioral_dnn.h5` model on A1-A10 responses + age + family history + genetic markers → produces a risk probability

2. **Eye Tracking LSTM** — If you upload a video file:
   - OpenCV extracts frames
   - dlib detects facial landmarks (if available)
   - Computes EAR (Eye Aspect Ratio), MAR (Mouth Aspect Ratio), Blink Frequency using the formulas from your paper
   - Runs `eye_lstm.h5` on these features → produces an eye-tracking risk probability

3. **MRI CNN** — If you upload an MRI image:
   - Preprocesses image to 128×128 grayscale
   - Runs `mri_cnn.h5` → produces brain scan risk probability

4. **Fusion Model** — Combines all three probabilities using `fusion_model.h5`

5. **SHAP Values** — Computed based on each model's contribution to the final risk score

6. **Therapy Recommendations** — Generated based on specific A1-A10 flags (not random!)

### What was wrong before (fixed now):
- ❌ Old: Eye tracking used `Math.random()` for EAR/MAR/blink values
- ❌ Old: MRI used `Math.random()` for brain volume index
- ❌ Old: Risk score was random — not from models
- ❌ Old: All data stored in browser localStorage (lost on refresh)
- ✅ New: Real model inference via backend API
- ✅ New: Real video/image processing with OpenCV
- ✅ New: All data persisted in MongoDB Atlas
- ✅ New: Correct rule-based fallback when TensorFlow not installed

---

## 🗄️ MongoDB Atlas

Connection string is pre-configured in `backend/.env`:
```
MONGO_URI=mongodb+srv://ashwinimanikandan19_db_user:ashwini8@cluster0.htxxahg.mongodb.net/asd_curepath
```

Collections created automatically:
- `users` — doctors, therapists, admins
- `patients` — all patient records with visits

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get session |
| GET | `/api/patients` | List patients |
| POST | `/api/patients` | Create patient |
| GET | `/api/patients/:id` | Get patient |
| POST | `/api/patients/:id/analyze` | **Run AI analysis** |
| PUT | `/api/patients/:id/referral` | Update referral |
| PUT | `/api/patients/:id/doctor-notes` | Save notes |
| POST | `/api/patients/:id/share-report` | Share with parent |
| GET | `/api/form/:token` | Get form info (public) |
| POST | `/api/form/:token` | Submit parent form (public) |
| GET | `/api/report/:id/:visit` | Get parent report (public) |
| GET | `/api/therapists` | List therapists |
| GET | `/api/stats` | Dashboard stats |
| GET | `/api/health` | Health check |

---

## 📊 Model Input Format

### Behavioral DNN Input (13 features):
```
[A1_risk, A2_risk, A3_risk, A4_risk, A5_risk, A6_risk, A7_risk, A8_risk, A9_risk, A10_risk, age, family_history_binary, genetic_markers_binary]
```
Where `risk=1.0` (flagged), `0.5` (sometimes), `0.0` (not flagged)

### Eye LSTM Input (10 timesteps × 3 features):
```
[[EAR, MAR, blink_frequency], ...] × 10
```

### MRI CNN Input:
```
(1, 128, 128, 1) — normalized grayscale image
```

### Fusion Model Input (3 features):
```
[behavioral_probability, eye_probability, mri_probability]
```

---

## 🐛 Troubleshooting

**Backend won't connect to MongoDB:**
- Check internet connection
- Verify Atlas cluster is running at htxxahg.mongodb.net
- Check the username/password in .env

**Models not loading:**
- Make sure TensorFlow is installed: `pip install tensorflow`
- Check that all 8 files are in `backend/trained_models/`
- Check the server logs for specific error messages

**Eye tracking gives no metrics:**
- Install dlib for full landmark detection: `pip install dlib`
- Without dlib, basic Haar cascade detection is used as fallback
- Video must contain a clearly visible face

**Wrong results for patients:**
- This is now fixed — results come from your real trained models
- The risk score depends on which models are loaded (see health endpoint: `GET /api/health`)
