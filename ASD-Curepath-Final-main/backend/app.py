"""
ASD CurePath - Backend API
Flask + MongoDB Atlas + Real Trained Models
"""

# Auto-install dependencies
import subprocess, sys

def _install(pkg):
    subprocess.check_call([sys.executable, "-m", "pip", "install", pkg, "-q"],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

REQUIRED = {
    "flask":      "flask",
    "flask_cors": "flask-cors",
    "pymongo":    "pymongo",
    "dns":        "dnspython",
    "werkzeug":   "werkzeug",
    "numpy":      "numpy",
    "cv2":        "opencv-python-headless",
    "joblib":     "joblib",
}
for mod, pkg in REQUIRED.items():
    try:
        __import__(mod)
    except ImportError:
        print(f"[SETUP] Installing {pkg}...")
        _install(pkg)

try:
    import tensorflow as tf
    print("[OK] TensorFlow already installed")
except ImportError:
    print("[SETUP] Installing tensorflow (please wait ~2 min)...")
    try:
        _install("tensorflow")
        import tensorflow as tf
        print("[OK] TensorFlow installed")
    except Exception as e:
        print(f"[WARN] TensorFlow not available: {e}")

# Imports
import os, json, uuid, traceback, logging
import cv2
import numpy as np
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash

try:
    import tensorflow as tf
    TF_OK = True
    print("[OK] TensorFlow loaded")
except Exception:
    TF_OK = False
    print("[WARN] TensorFlow not available - using rule-based fallback")

try:
    import joblib
    JOBLIB_OK = True
except Exception:
    JOBLIB_OK = False

try:
    import dlib
    DLIB_OK = True
    print("[OK] dlib loaded")
except Exception:
    DLIB_OK = False
    print("[WARN] dlib not available - using OpenCV fallback for eye tracking")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Config
MONGO_URI  = "mongodb+srv://ashwinimanikandan19_db_user:ashwini8@cluster0.htxxahg.mongodb.net/asd_curepath?retryWrites=true&w=majority"
MODELS_DIR = os.path.join(os.path.dirname(__file__), "trained_models")
PORT       = 5000

app = Flask(__name__)
CORS(app, origins="*")

# MongoDB
db = None

def connect_mongo():
    global db
    print("=" * 55)
    print("  ASD CurePath - Connecting to MongoDB Atlas...")
    print("=" * 55)
    for attempt in range(1, 4):
        try:
            print(f"[DB] Attempt {attempt}/3...")
            c = MongoClient(MONGO_URI,
                            serverSelectionTimeoutMS=10000,
                            connectTimeoutMS=10000,
                            socketTimeoutMS=10000)
            c.admin.command("ping")
            db = c["asd_curepath"]
            print("[DB] Connected to MongoDB Atlas!")
            print("[DB] Database: asd_curepath")
            print("=" * 55)
            return True
        except Exception as e:
            print(f"[DB] Attempt {attempt} failed: {e}")
            if "authentication" in str(e).lower():
                print("[DB] FIX: Wrong username or password in connection string")
                break
            if attempt < 3:
                import time; time.sleep(2)
    print("[DB] FAILED - server starts but login will not work")
    print("=" * 55)
    return False

connect_mongo()

# Feature order (verified from behavioral_scaler.pkl mean values):
# [0-9]  A1..A10 binary (0 or 1)
# [10]   age (raw integer)
# [11]   jaundice (0=no, 1=yes)
# [12]   family_history (0=no, 1=yes)
# [13]   ethnicity (label encoded 0-10)
# [14]   gender (0=female, 1=male)
# Total = 15 features matching behavioral_input_dim=15

RISK_MAP = {
    "A1": "no", "A2": "no",  "A3": "no",  "A4": "no",  "A5": "no",
    "A6": "no", "A7": "no",  "A8": "yes", "A9": "yes", "A10": "yes"
}

ETHNICITY_CLASSES = [
    "?", "asian", "black", "hispanic", "latino",
    "middle eastern", "others", "pasifika",
    "south asian", "turkish", "white-european"
]

models   = {}
scalers  = {}
encoders = {}
meta     = {}
shap_imp = {}

def _load_pkl(path):
    if JOBLIB_OK:
        try:
            return joblib.load(path)
        except Exception:
            pass
    import pickle
    for enc in ["latin1", "bytes"]:
        try:
            with open(path, "rb") as f:
                return pickle.load(f, encoding=enc)
        except Exception:
            continue
    raise RuntimeError(f"Cannot load {path}")

def load_models():
    global models, scalers, encoders, meta, shap_imp
    if not os.path.isdir(MODELS_DIR):
        logger.warning(f"trained_models/ folder not found at {MODELS_DIR}")
        return

    p = os.path.join(MODELS_DIR, "model_meta.json")
    if os.path.exists(p):
        meta = json.load(open(p))
        logger.info(f"[OK] model_meta: {meta}")

    p = os.path.join(MODELS_DIR, "shap_feature_importance.json")
    if os.path.exists(p):
        shap_imp = json.load(open(p))
        logger.info("[OK] SHAP importances loaded")

    for name, fname in [("behavioral", "behavioral_scaler.pkl"),
                        ("eye",        "eye_scaler.pkl")]:
        p = os.path.join(MODELS_DIR, fname)
        if os.path.exists(p):
            try:
                scalers[name] = _load_pkl(p)
                logger.info(f"[OK] Scaler: {name} (n={getattr(scalers[name],'n_features_in_','?')})")
            except Exception as e:
                logger.warning(f"[WARN] Scaler {name}: {e}")

    p = os.path.join(MODELS_DIR, "behavioral_encoder.pkl")
    if os.path.exists(p):
        try:
            encoders.update(_load_pkl(p))
            logger.info(f"[OK] Encoders: {list(encoders.keys())}")
        except Exception as e:
            logger.warning(f"[WARN] Encoder: {e}")

    if not TF_OK:
        return

    for name, fname in [("behavioral_dnn", "behavioral_dnn.h5"),
                        ("eye_lstm",       "eye_lstm.h5"),
                        ("mri_cnn",        "mri_cnn.h5"),
                        ("fusion_model",   "fusion_model.h5")]:
        p = os.path.join(MODELS_DIR, fname)
        if os.path.exists(p):
            try:
                models[name] = tf.keras.models.load_model(p, compile=False)
                logger.info(f"[OK] Model: {name} in={models[name].input_shape} out={models[name].output_shape}")
            except Exception as e:
                logger.error(f"[ERROR] Model {name}: {e}")

load_models()

# Feature Engineering
def build_behavioral_features(responses, age, gender, family_history,
                               jaundice="no", ethnicity="others"):
    feats = []
    for q in ["A1","A2","A3","A4","A5","A6","A7","A8","A9","A10"]:
        ans  = str(responses.get(q, "no")).lower()
        risk = RISK_MAP[q]
        feats.append(1 if (ans == risk or ans == "sometimes") else 0)
    feats.append(float(age))
    feats.append(1 if str(jaundice).lower() == "yes" else 0)
    feats.append(1 if str(family_history).lower() == "yes" else 0)
    eth = str(ethnicity).lower()
    eth_idx = ETHNICITY_CLASSES.index(eth) if eth in ETHNICITY_CLASSES else ETHNICITY_CLASSES.index("others")
    feats.append(float(eth_idx))
    feats.append(1 if str(gender).lower() in ("male", "m") else 0)
    return np.array(feats, dtype=np.float32)

# Predictions
def predict_behavioral(responses, age, gender, family_history,
                       jaundice="no", ethnicity="others"):
    feats = build_behavioral_features(responses, age, gender,
                                      family_history, jaundice, ethnicity)
    X = feats.reshape(1, -1)
    if "behavioral" in scalers:
        try:
            X = scalers["behavioral"].transform(X)
        except Exception as e:
            logger.warning(f"Behavioral scaler failed: {e}")
    if "behavioral_dnn" in models:
        try:
            pred = models["behavioral_dnn"].predict(X, verbose=0)
            p = float(pred[0][0]) if pred.shape[-1] == 1 else float(pred[0][1])
            return round(p, 4)
        except Exception as e:
            logger.error(f"DNN predict error: {e}")
    # Rule-based fallback
    flagged = sum(1 for q, rv in RISK_MAP.items() if responses.get(q) == rv)
    base = flagged / 10.0
    if str(family_history).lower() == "yes": base += 0.15
    if int(age) < 5: base += 0.10
    return round(min(0.97, base), 4)


def predict_eye(ear, mar, blink_freq):
    ear_dev    = abs(float(ear) - 0.28)
    blink_norm = min(float(blink_freq) / 30.0, 1.0)
    frame = np.array([ear, mar, blink_freq, ear_dev, blink_norm], dtype=np.float32)
    seq   = np.tile(frame, (30, 1))
    if "eye" in scalers:
        try:
            seq = scalers["eye"].transform(seq)
        except Exception as e:
            logger.warning(f"Eye scaler failed: {e}")
    seq = seq.reshape(1, 30, 5)
    if "eye_lstm" in models:
        try:
            pred = models["eye_lstm"].predict(seq, verbose=0)
            p = float(pred[0][0]) if pred.shape[-1] == 1 else float(pred[0][1])
            return round(p, 4)
        except Exception as e:
            logger.error(f"LSTM predict error: {e}")
    risk = 0.0
    if float(ear) < 0.25: risk += 0.35
    if float(mar) > 0.45: risk += 0.20
    if float(blink_freq) < 12: risk += 0.25
    return round(min(0.95, risk), 4)


def predict_mri(image_array):
    X = image_array.reshape(1, 224, 224, 3)
    if "mri_cnn" in models:
        try:
            pred = models["mri_cnn"].predict(X, verbose=0)
            p = float(pred[0][0]) if pred.shape[-1] == 1 else float(pred[0][1])
            return round(p, 4)
        except Exception as e:
            logger.error(f"CNN predict error: {e}")
    return None


def predict_fusion(b_prob, e_prob, m_prob):
    # Build 128-dim fused embedding: dnn(32) + cnn(64) + lstm(32)
    # Use b_prob as fallback for missing modalities so they don't drag score down
    e = e_prob if e_prob is not None else b_prob
    m = m_prob if m_prob is not None else b_prob
    dnn_part  = np.full(32, b_prob, dtype=np.float32)
    cnn_part  = np.full(64, m,      dtype=np.float32)
    lstm_part = np.full(32, e,      dtype=np.float32)
    fused = np.concatenate([dnn_part, cnn_part, lstm_part]).reshape(1, -1)
    if "fusion_model" in models:
        try:
            pred = models["fusion_model"].predict(fused, verbose=0)
            p = float(pred[0][0]) if pred.shape[-1] == 1 else float(pred[0][1])
            return round(p, 4)
        except Exception as e:
            logger.error(f"Fusion predict error: {e}")
    return None


def extract_eye_features(video_bytes):
    try:
        tmp = "/tmp/asd_video.mp4"
        with open(tmp, "wb") as f:
            f.write(video_bytes)
        cap = cv2.VideoCapture(tmp)
        if not cap.isOpened():
            return None
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        face_cas = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        eye_cas  = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")
        ears, mars = [], []
        blink_count, prev_ear, frame_count = 0, 0.3, 0
        while True:
            ret, frame = cap.read()
            if not ret: break
            frame_count += 1
            if frame_count % 3 != 0: continue
            gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = face_cas.detectMultiScale(gray, 1.1, 5, minSize=(60, 60))
            if len(faces) > 0:
                fx, fy, fw, fh = faces[0]
                roi  = gray[fy:fy+fh, fx:fx+fw]
                eyes = eye_cas.detectMultiScale(roi, 1.1, 3)
                if len(eyes) >= 2:
                    avg_h = np.mean([eh for (_, _, _, eh) in eyes[:2]])
                    avg_w = np.mean([ew for (_, _, ew, _) in eyes[:2]])
                    ear   = float(np.clip(avg_h / (avg_w + 1e-6) * 0.5, 0.1, 0.5))
                    ears.append(ear)
                    if ear < 0.21 and prev_ear >= 0.21:
                        blink_count += 1
                    prev_ear = ear
                mars.append(float(np.clip(fh / (fw + 1e-6) * 0.3, 0.1, 0.8)))
        cap.release()
        try: os.remove(tmp)
        except: pass
        duration = frame_count / fps
        avg_ear  = float(np.mean(ears))  if ears  else 0.28
        avg_mar  = float(np.mean(mars))  if mars  else 0.40
        blink_fr = round((blink_count / duration) * 60, 1) if duration > 0 else 15.0
        return {"EAR": round(avg_ear, 3), "MAR": round(avg_mar, 3), "blinkFrequency": blink_fr}
    except Exception as e:
        logger.error(f"Eye extraction error: {e}")
        return None


def preprocess_mri(image_bytes):
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
            if img is None: return None
            img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
        img = cv2.resize(img, (224, 224))
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img = img.astype(np.float32) / 255.0
        return img
    except Exception as e:
        logger.error(f"MRI preprocess error: {e}")
        return None


def compute_risk(patient, visit, eye_prob=None, mri_prob=None):
    responses       = visit.get("responses", {})
    age             = int(patient.get("age", 5))
    gender          = patient.get("gender", "Male")
    family_history  = patient.get("family_history", "no")
    genetic_markers = patient.get("genetic_markers", "unknown")
    has_eye = visit.get("eye_tracking", {}).get("uploaded", False)
    has_mri = visit.get("mri_scan",     {}).get("uploaded", False)
    et      = visit.get("eye_tracking", {})

    flagged     = sum(1 for q, rv in RISK_MAP.items() if responses.get(q) == rv)
    flagged_ids = [q for q, rv in RISK_MAP.items() if responses.get(q) == rv]

    b_prob = predict_behavioral(responses, age, gender, family_history)

    e_prob = eye_prob
    if e_prob is None and has_eye and et.get("EAR") is not None:
        e_prob = predict_eye(et["EAR"], et.get("MAR", 0.4), et.get("blinkFrequency", 15))

    fusion_prob = predict_fusion(b_prob, e_prob, mri_prob)

    if fusion_prob is not None:
        # Fusion model output: blend with behavioral to prevent MRI from dominating
        # Behavioral DNN is the primary indicator for children; MRI is supplementary
        blended = 0.60 * b_prob + 0.40 * fusion_prob
        risk = round(blended * 100, 1)
    else:
        # Weighted average: behavioral is primary (60%), eye (25%), MRI (15%)
        # MRI gets lower weight because structural changes may not be present in young children
        weights = [(b_prob, 0.60)]
        if e_prob   is not None: weights.append((e_prob,   0.25))
        if mri_prob is not None: weights.append((mri_prob, 0.15))
        num = sum(p * w for p, w in weights)
        den = sum(w     for _, w in weights)
        risk = round((num / den) * 100, 1)

    risk = float(max(4.0, min(97.0, risk)))

    # Clinical safety override: behavioral screening is the gold standard for ASD in children.
    # Prevent a low MRI score from masking clear behavioral ASD markers.
    if flagged >= 7 and b_prob >= 0.65 and risk < 45:
        risk = max(risk, 50.0)   # floor at Moderate
    if flagged >= 9 and b_prob >= 0.80 and risk < 75:
        risk = max(risk, 75.0)   # floor at High

    severity = "High" if risk >= 75 else ("Moderate" if risk >= 45 else "Low")

    si = shap_imp
    behavioral_contrib = sum(
        si.get(q, 0.02) * 100 for q, rv in RISK_MAP.items() if responses.get(q) == rv
    )
    shap_values = [
        {"feature": "Behavioral Screening (A1-A10)", "value": round(behavioral_contrib, 1)},
        {"feature": "Age at Assessment",              "value": round(si.get("age", 0.03) * age * 2, 1)},
        {"feature": "Family History of ASD",          "value": 15.0 if family_history == "yes" else 0.0},
        {"feature": "Genetic Markers",                "value": 10.0 if genetic_markers == "yes" else 0.0},
        {"feature": "Eye Movement Analysis",          "value": round((e_prob or 0) * 18, 1) if has_eye else 0.0},
        {"feature": "Brain Scan (MRI)",               "value": round((mri_prob or 0) * 13, 1) if has_mri else 0.0},
    ]

    model_breakdown = {
        "dnn":  round(b_prob * 100, 1),
        "lstm": round((e_prob or 0) * 100, 1) if has_eye else None,
        "cnn":  round((mri_prob or 0) * 100, 1) if has_mri else None,
    }

    therapies = generate_therapies(risk, severity, flagged, flagged_ids, responses, age)

    return {
        "riskScore":      risk,
        "severity":       severity,
        "alertRequired":  risk >= 75,
        "shapValues":     shap_values,
        "modelBreakdown": model_breakdown,
        "therapies":      therapies,
        "flagged":        flagged,
        "responses":      responses,
        "models_used":    list(models.keys()),
    }


def generate_therapies(risk, severity, flagged, flagged_ids, responses, age):
    if risk < 50:
        return [{"name": "Developmental Monitoring", "priority": "Routine",
                 "referTo": "Pediatrician / Child Development Specialist",
                 "referralUrgency": "Next routine check-up",
                 "clinicalRationale": f"Risk score {risk}% - below clinical threshold.",
                 "department": "behavioral",
                 "parentSummary": "Current results show low risk. Regular check-ups ensure any changes are caught early.",
                 "parentTip": "Keep a diary of milestones - first words, social games, new skills. Bring it to every check-up."}]

    therapies = []

    if flagged >= 3:
        therapies.append({"name": "ABA Therapy", "priority": "High",
            "referTo": "Board-Certified Behavior Analyst (BCBA)",
            "referralUrgency": "Immediate - within 1 week",
            "clinicalRationale": f"{flagged}/10 behavioral deficits flagged: {', '.join(flagged_ids)}.",
            "department": "behavioral",
            "parentSummary": "A therapist works one-on-one with your child using play and rewards to build communication and social skills.",
            "parentTip": "Join sessions when possible and practice the same techniques at home between visits."})

    if responses.get("A2") == "no" or responses.get("A5") == "no" or responses.get("A9") == "yes":
        lang_flags = [x for x, c in [
            ("A2 (no name response)", responses.get("A2") == "no"),
            ("A5 (no gestures)",      responses.get("A5") == "no"),
            ("A9 (echolalia)",        responses.get("A9") == "yes")] if c]
        therapies.append({"name": "Speech & Language Therapy", "priority": "High",
            "referTo": "Licensed Speech-Language Pathologist (SLP)",
            "referralUrgency": "Within 2 weeks",
            "clinicalRationale": f"Language flags: {', '.join(lang_flags)}.",
            "department": "speech",
            "parentSummary": "Helps your child express needs and understand others at their own pace.",
            "parentTip": "Narrate your day to your child. This builds language naturally at home."})

    if responses.get("A10") == "yes":
        therapies.append({"name": "Sensory Integration Therapy",
            "priority": "High" if severity == "High" else "Medium",
            "referTo": "Occupational Therapist (OT) with sensory integration certification",
            "referralUrgency": "Within 2 weeks" if severity == "High" else "Within 4 weeks",
            "clinicalRationale": "A10 (unusual sensory reactions) flagged - sensory processing dysfunction.",
            "department": "sensory",
            "parentSummary": "Helps your child manage sounds, textures, and lights without being overwhelmed.",
            "parentTip": "Note what overwhelms your child and share with the therapist to personalise the plan."})

    if (responses.get("A4") == "no" or responses.get("A5") == "no") and age < 8:
        motor = [x for x, c in [("A4", responses.get("A4") == "no"),
                                  ("A5", responses.get("A5") == "no")] if c]
        therapies.append({"name": "Occupational Therapy", "priority": "Medium",
            "referTo": "Registered Occupational Therapist (OT)",
            "referralUrgency": "Within 4-6 weeks",
            "clinicalRationale": f"Fine motor flags: {', '.join(motor)}. Age {age} - critical development window.",
            "department": "sensory",
            "parentSummary": "Builds independence in everyday tasks through fun step-by-step practice.",
            "parentTip": "Create a visual chart for morning routines. Children with ASD thrive on predictable structure."})

    if responses.get("A3") == "no" or responses.get("A6") == "no":
        social = [x for x, c in [
            ("A3 (no pointing)",    responses.get("A3") == "no"),
            ("A6 (no peer interest)", responses.get("A6") == "no")] if c]
        therapies.append({"name": "Social Skills Training", "priority": "Medium",
            "referTo": "Child Psychologist",
            "referralUrgency": "Within 4-6 weeks",
            "clinicalRationale": f"Social flags: {', '.join(social)}.",
            "department": "social",
            "parentSummary": "Helps your child practice making friends in a safe guided group setting.",
            "parentTip": "Arrange one-on-one playdates with a familiar child - less overwhelming than large groups."})

    if not therapies:
        therapies.append({"name": "Clinical Evaluation", "priority": "High",
            "referTo": "Child Development Specialist",
            "referralUrgency": "Within 1 week",
            "clinicalRationale": f"Risk score {risk}% - further clinical evaluation required.",
            "department": "behavioral",
            "parentSummary": "Your doctor recommends a detailed evaluation to understand your child's needs.",
            "parentTip": "Keep notes of any behaviors you notice at home and bring them to the evaluation."})

    return therapies


# Helpers
def ok(data=None):
    return jsonify({"ok": True, "data": data})

def err(msg, code=400):
    return jsonify({"ok": False, "error": msg}), code

def get_db():
    if db is None:
        raise RuntimeError("MongoDB not connected. Allow 0.0.0.0/0 in Atlas Network Access.")
    return db

def get_user():
    token = request.headers.get("Authorization", "").replace("Bearer ", "").strip()
    if not token:
        raise PermissionError("Not authenticated")
    user = get_db()["users"].find_one({"session_token": token, "is_active": True})
    if not user:
        raise PermissionError("Invalid or expired session")
    return user

def clean(obj):
    if isinstance(obj, dict):
        return {k: clean(v) for k, v in obj.items() if k != "_id"}
    if isinstance(obj, list):
        return [clean(i) for i in obj]
    if isinstance(obj, ObjectId):
        return str(obj)
    return obj


def seed_db():
    try:
        users = get_db()["users"]
        if users.count_documents({}) > 0:
            return
        now = datetime.utcnow().isoformat()
        defaults = [
            {"id":"admin-1","name":"Hospital Admin","email":"admin@hospital.com",
             "password":generate_password_hash("admin123"),"role":"admin",
             "department":"Administration","phone":"","is_active":True,
             "session_token":None,"created_at":now},
            {"id":"doc-1","name":"Dr. Sarah Johnson","email":"doctor@hospital.com",
             "password":generate_password_hash("doctor123"),"role":"doctor",
             "department":"Child Development & Neurology","phone":"+91 98765 43210",
             "is_active":True,"session_token":None,"created_at":now},
            {"id":"doc-2","name":"Dr. Rajan Patel","email":"rajan@hospital.com",
             "password":generate_password_hash("doctor123"),"role":"doctor",
             "department":"Developmental Pediatrics","phone":"+91 98765 43211",
             "is_active":True,"session_token":None,"created_at":now},
            {"id":"th-1","name":"Mr. Arjun Kumar","email":"arjun@hospital.com",
             "password":generate_password_hash("therapist123"),"role":"therapist",
             "department":"behavioral","qualification":"BCBA","phone":"+91 98765 43212",
             "available_days":["Mon","Wed","Fri","Sat"],
             "is_active":True,"session_token":None,"created_at":now},

        ]
        users.insert_many(defaults)
        logger.info("[OK] DB seeded with default users")
    except Exception as e:
        logger.error(f"Seed error: {e}")


# Routes

@app.route("/api/health")
def health():
    return ok({"status": "ok", "db": "connected" if db else "disconnected",
               "models": list(models.keys()), "scalers": list(scalers.keys())})


@app.route("/api/auth/login", methods=["POST"])
def login():
    try:
        data = request.json or {}
        email    = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", "")).strip()
        if not email or not password:
            return err("Email and password are required")
        users = get_db()["users"]
        user  = users.find_one({"email": email, "is_active": True})
        if not user or not check_password_hash(user["password"], password):
            return err("Invalid email or password")
        token = str(uuid.uuid4())
        users.update_one({"_id": user["_id"]}, {"$set": {"session_token": token}})
        user["session_token"] = token
        return ok(clean(user))
    except RuntimeError as e:
        return err(str(e), 503)
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    try:
        u = get_user()
        get_db()["users"].update_one({"_id": u["_id"]}, {"$set": {"session_token": None}})
    except Exception:
        pass
    return ok()


@app.route("/api/auth/me")
def me():
    try:
        return ok(clean(get_user()))
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/users")
def list_users():
    try:
        u = get_user()
        if u["role"] != "admin": return err("Forbidden", 403)
        role = request.args.get("role")
        filt = {"role": role} if role else {}
        return ok([clean(u) for u in get_db()["users"].find(filt, {"password": 0})])
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/users", methods=["POST"])
def create_user():
    try:
        admin = get_user()
        if admin["role"] != "admin": return err("Forbidden", 403)
        data = request.json or {}
        for f in ["name", "email", "password", "role"]:
            if not data.get(f): return err(f"'{f}' is required")
        users = get_db()["users"]
        if users.find_one({"email": data["email"].lower()}):
            return err("This email is already registered")
        u = {
            "id":            str(uuid.uuid4()),
            "name":          data["name"].strip(),
            "email":         data["email"].strip().lower(),
            "password":      generate_password_hash(data["password"]),
            "role":          data["role"],
            "department":    data.get("department", ""),
            "phone":         data.get("phone", ""),
            "qualification": data.get("qualification", ""),
            "available_days":data.get("available_days", []),
            "is_active":     True,
            "session_token": None,
            "created_at":    datetime.utcnow().isoformat(),
        }
        users.insert_one(u)
        return ok(clean({k: v for k, v in u.items() if k != "password"}))
    except PermissionError as e:
        return err(str(e), 401)
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/users/<uid>", methods=["PUT"])
def update_user(uid):
    try:
        admin = get_user()
        if admin["role"] != "admin": return err("Forbidden", 403)
        data = request.json or {}
        upd  = {k: data[k] for k in ["name","email","department","phone",
                                       "qualification","available_days","is_active"] if k in data}
        # Accept camelCase availableDays from frontend and store as available_days
        if "availableDays" in data:
            upd["available_days"] = data["availableDays"]
        if data.get("password"):
            upd["password"] = generate_password_hash(data["password"])
        get_db()["users"].update_one({"id": uid}, {"$set": upd})
        return ok({"updated": True})
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/users/<uid>/toggle", methods=["POST"])
def toggle_user(uid):
    try:
        admin = get_user()
        if admin["role"] != "admin": return err("Forbidden", 403)
        user = get_db()["users"].find_one({"id": uid})
        if not user: return err("Not found", 404)
        new_status = not user.get("is_active", True)
        get_db()["users"].update_one({"id": uid}, {"$set": {"is_active": new_status}})
        return ok({"is_active": new_status})
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/users/<uid>", methods=["DELETE"])
def delete_user(uid):
    try:
        admin = get_user()
        if admin["role"] != "admin": return err("Forbidden", 403)
        get_db()["users"].delete_one({"id": uid})
        return ok()
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/therapists")
def list_therapists():
    try:
        get_user()
        dept     = request.args.get("department")
        date_str = request.args.get("date")
        filt     = {"role": "therapist"}
        if dept: filt["department"] = dept
        # Only filter active when a specific dept/date is requested (booking context)
        # Admin listing needs all therapists including inactive
        if date_str or (dept and request.args.get("active_only") == "1"):
            filt["is_active"] = True
        result = [clean(u) for u in get_db()["users"].find(filt, {"password": 0})]
        if date_str and dept:
            try:
                day = datetime.strptime(date_str, "%Y-%m-%d").strftime("%a")
                result = [t for t in result if day in (t.get("available_days") or [])]
            except Exception:
                pass
        return ok(result)
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/stats")
def stats():
    try:
        get_user()
        users = get_db()["users"]
        pats  = list(get_db()["patients"].find({}))
        return ok({
            "doctors":    users.count_documents({"role": "doctor",    "is_active": True}),
            "therapists": users.count_documents({"role": "therapist", "is_active": True}),
            "total":      len(pats),
            "complete":   sum(1 for p in pats if p.get("status") == "complete"),
            "highRisk":   sum(1 for p in pats
                              if ((p.get("visits") or [{}])[-1].get("result") or {}).get("severity") == "High"),
        })
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/patients")
def list_patients():
    try:
        u    = get_user()
        filt = {} if u["role"] == "admin" else {"assigned_doctor": u["id"]}
        return ok([clean(p) for p in get_db()["patients"].find(filt)])
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/patients/<pid>")
def get_patient(pid):
    try:
        get_user()
        p = get_db()["patients"].find_one({"id": pid})
        if not p: return err("Patient not found", 404)
        return ok(clean(p))
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/patients", methods=["POST"])
def create_patient():
    try:
        u = get_user()
        if u["role"] not in ("doctor", "admin"): return err("Forbidden", 403)
        data = request.json or {}
        for f in ["name", "age", "gender"]:
            if not data.get(f): return err(f"'{f}' is required")
        token = "tok-" + uuid.uuid4().hex
        pid   = "pat-" + uuid.uuid4().hex[:12]
        now   = datetime.utcnow().isoformat()
        patient = {
            "id": pid, "name": data["name"].strip(), "age": int(data["age"]),
            "gender": data["gender"],
            "family_history":  data.get("family_history",  "no"),
            "genetic_markers": data.get("genetic_markers", "unknown"),
            "parent_name":  data.get("parent_name",  "").strip(),
            "parent_phone": data.get("parent_phone", ""),
            "parent_email": data.get("parent_email", ""),
            "hospital_name":        "ASD CurePath Hospital",
            "assigned_doctor":      u["id"],
            "assigned_doctor_name": u["name"],
            "status":            "awaiting_form",
            "active_form_token": token,
            "visits": [{
                "id":          "v-" + uuid.uuid4().hex,
                "doctor_id":   u["id"],
                "doctor_name": u["name"],
                "form_token":  token,
                "date":        now,
                "responses":        {},
                "form_submitted":   False,
                "form_submitted_at":None,
                "eye_tracking": {"uploaded":False,"file_name":None,"EAR":None,"MAR":None,"blinkFrequency":None},
                "mri_scan":     {"uploaded":False,"file_name":None,"brainVolumeIndex":None},
                "clinical_notes":  "",
                "doctor_notes":    "",
                "result":          None,
                "referral_status": {},
                "report_shared":   False,
                "report_shared_at":None,
                "next_visit_date": None,
            }],
            "created_at": now,
            "updated_at": now,
        }
        get_db()["patients"].insert_one(patient)
        return ok(clean(patient))
    except PermissionError as e:
        return err(str(e), 401)
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/patients/<pid>", methods=["DELETE"])
def delete_patient(pid):
    try:
        u = get_user()
        if u["role"] not in ("doctor","admin"): return err("Forbidden", 403)
        get_db()["patients"].delete_one({"id": pid})
        return ok()
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/form/<token>")
def get_form(token):
    try:
        p = get_db()["patients"].find_one({"active_form_token": token})
        if not p: return err("Invalid link", 404)
        last = p["visits"][-1]
        if last.get("form_submitted"):
            return ok({"child_name": p["name"], "already_submitted": True})
        return ok({"child_name": p["name"], "age": p["age"], "already_submitted": False})
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/form/<token>", methods=["POST"])
def submit_form(token):
    try:
        data      = request.json or {}
        responses = data.get("responses", {})
        if not responses: return err("No responses provided")
        patients = get_db()["patients"]
        p = patients.find_one({"active_form_token": token})
        if not p: return err("Invalid or expired link", 404)
        visits = p["visits"]
        vi = len(visits) - 1
        visits[vi]["responses"]         = responses
        visits[vi]["form_submitted"]     = True
        visits[vi]["form_submitted_at"]  = datetime.utcnow().isoformat()
        patients.update_one({"id": p["id"]},
                            {"$set": {"visits": visits, "status": "form_submitted",
                                      "updated_at": datetime.utcnow().isoformat()}})
        return ok({"submitted": True})
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/patients/<pid>/analyze", methods=["POST"])
def analyze(pid):
    try:
        u = get_user()
        if u["role"] not in ("doctor","admin"): return err("Forbidden", 403)
        patients = get_db()["patients"]
        p = patients.find_one({"id": pid})
        if not p: return err("Patient not found", 404)

        visits   = p["visits"]
        vi       = len(visits) - 1
        visit    = visits[vi]
        notes    = request.form.get("clinical_notes", "")
        eye_file = request.files.get("eye_file")
        mri_file = request.files.get("mri_file")

        eye_prob = None
        mri_prob = None

        if eye_file:
            feats = extract_eye_features(eye_file.read())
            visit["eye_tracking"] = {
                "uploaded":      True,
                "file_name":     eye_file.filename,
                "EAR":           feats["EAR"]           if feats else None,
                "MAR":           feats["MAR"]           if feats else None,
                "blinkFrequency":feats["blinkFrequency"]if feats else None,
            }
            if feats:
                eye_prob = predict_eye(feats["EAR"], feats["MAR"], feats["blinkFrequency"])

        if mri_file:
            img      = preprocess_mri(mri_file.read())
            mri_prob = predict_mri(img) if img is not None else None
            visit["mri_scan"] = {
                "uploaded":        True,
                "file_name":       mri_file.filename,
                "brainVolumeIndex":mri_prob,
            }

        if notes:
            visit["clinical_notes"] = notes

        visit["result"] = compute_risk(p, visit, eye_prob=eye_prob, mri_prob=mri_prob)
        visits[vi]      = visit

        patients.update_one({"id": pid},
                            {"$set": {"visits": visits, "status": "complete",
                                      "updated_at": datetime.utcnow().isoformat()}})
        return ok(clean(patients.find_one({"id": pid})))
    except PermissionError as e:
        return err(str(e), 401)
    except Exception as e:
        logger.error(traceback.format_exc())
        return err(str(e), 500)


@app.route("/api/patients/<pid>/referral", methods=["PUT"])
def update_referral(pid):
    try:
        get_user()
        data     = request.json or {}
        patients = get_db()["patients"]
        p        = patients.find_one({"id": pid})

        if not p:
            return err("Not found", 404)

        vi      = data.get("visit_index", len(p["visits"]) - 1)
        therapy = data.get("therapy_name")
        visits  = p["visits"]

        # Ensure referral_status exists
        if not visits[vi].get("referral_status"):
            visits[vi]["referral_status"] = {}

        # 🔥 FIX: extract booking_details properly
        bd = data.get("booking_details", {})

        visits[vi]["referral_status"][therapy] = {
            "status": data.get("status"),
            "booking_details": {
                "date": bd.get("date"),
                "slot": bd.get("slot"),
                "mode": bd.get("mode"),
                "therapistId": bd.get("therapistId"),

                # ✅ MAIN FIX (this was missing before)
                "therapistName": bd.get("therapistName", ""),
                "therapistQual": bd.get("therapistQual", ""),
            },
            "updated_at": datetime.utcnow().isoformat(),
        }

        patients.update_one(
            {"id": pid},
            {"$set": {
                "visits": visits,
                "updated_at": datetime.utcnow().isoformat()
            }}
        )

        return ok(clean(patients.find_one({"id": pid})))

    except PermissionError as e:
        return err(str(e), 401)
    except Exception as e:
        return err(str(e), 500)


@app.route("/api/patients/<pid>/doctor-notes", methods=["PUT"])
def update_notes(pid):
    try:
        get_user()
        data     = request.json or {}
        patients = get_db()["patients"]
        p        = patients.find_one({"id": pid})
        if not p: return err("Not found", 404)
        vi     = data.get("visit_index", len(p["visits"]) - 1)
        visits = p["visits"]
        visits[vi]["doctor_notes"] = data.get("notes", "")
        patients.update_one({"id": pid},
                            {"$set": {"visits": visits,
                                      "updated_at": datetime.utcnow().isoformat()}})
        return ok(clean(patients.find_one({"id": pid})))
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/patients/<pid>/share-report", methods=["POST"])
def share_report(pid):
    try:
        get_user()
        data     = request.json or {}
        patients = get_db()["patients"]
        p        = patients.find_one({"id": pid})
        if not p: return err("Not found", 404)
        vi     = data.get("visit_index", len(p["visits"]) - 1)
        visits = p["visits"]
        booked = sum(1 for r in (visits[vi].get("referral_status") or {}).values()
                     if r.get("status") == "booked")
        visits[vi]["report_shared"]              = True
        visits[vi]["report_shared_at"]           = datetime.utcnow().isoformat()
        visits[vi]["last_shared_referral_count"] = booked
        patients.update_one({"id": pid},
                            {"$set": {"visits": visits,
                                      "updated_at": datetime.utcnow().isoformat()}})
        return ok(clean(patients.find_one({"id": pid})))
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/patients/<pid>/schedule-followup", methods=["POST"])
def schedule_followup(pid):
    try:
        u        = get_user()
        data     = request.json or {}
        next_date= data.get("next_visit_date")
        if not next_date: return err("next_visit_date required")
        patients = get_db()["patients"]
        p        = patients.find_one({"id": pid})
        if not p: return err("Not found", 404)
        token  = "tok-" + uuid.uuid4().hex
        visits = p["visits"]
        visits[-1]["next_visit_date"] = next_date
        now = datetime.utcnow().isoformat()
        visits.append({
            "id":          "v-" + uuid.uuid4().hex,
            "doctor_id":   u["id"],
            "doctor_name": u["name"],
            "form_token":  token,
            "date":        now,
            "responses":        {},
            "form_submitted":   False,
            "form_submitted_at":None,
            "eye_tracking": {"uploaded":False,"file_name":None,"EAR":None,"MAR":None,"blinkFrequency":None},
            "mri_scan":     {"uploaded":False,"file_name":None,"brainVolumeIndex":None},
            "clinical_notes":  "",
            "doctor_notes":    "",
            "result":          None,
            "referral_status": {},
            "report_shared":   False,
            "report_shared_at":None,
            "next_visit_date": None,
        })
        patients.update_one({"id": pid},
                            {"$set": {"visits": visits,
                                      "active_form_token": token,
                                      "status":            "awaiting_form",
                                      "updated_at":        now}})
        return ok(clean(patients.find_one({"id": pid})))
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/therapist/sessions")
def therapist_sessions():
    try:
        u = get_user()
        if u["role"] != "therapist":
            return err("Forbidden", 403)

        sessions = []

        for p in get_db()["patients"].find({}):
            for vi, visit in enumerate(p.get("visits", [])):
                for therapy, ref in (visit.get("referral_status") or {}).items():
                    bd = ref.get("booking_details") or {}

                    if ref.get("status") == "booked" and bd.get("therapistId") == u["id"]:
                        sessions.append({
                            "patient_id": p["id"],
                            "patient_name": p["name"],
                            "patient_age": p["age"],

                            # ✅ ADD THESE (MAIN FIX)
                            "parent_name": p.get("parent_name", ""),
                            "parent_phone": p.get("parent_phone", ""),

                            # Doctor
                            "doctor_name": visit.get("doctor_name", ""),

                            # Medical
                            "risk_score": (visit.get("result") or {}).get("riskScore"),
                            "severity": (visit.get("result") or {}).get("severity"),
                            "diagnosis": (visit.get("result") or {}).get("severity"),

                            # Booking
                            "visit_index": vi,
                            "therapy": therapy,
                            "booking_details": bd,

                            "session_notes": ref.get("session_notes", ""),
                            "session_done": ref.get("session_done", False),
                        })

        sessions.sort(key=lambda x: x.get("booking_details", {}).get("date", ""))
        return ok(sessions)

    except PermissionError as e:
        return err(str(e), 401)

@app.route("/api/patients/<pid>/session-notes", methods=["PUT"])
def session_notes(pid):
    try:
        get_user()
        data     = request.json or {}
        patients = get_db()["patients"]
        p        = patients.find_one({"id": pid})
        if not p: return err("Not found", 404)
        vi      = data.get("visit_index", 0)
        therapy = data.get("therapy_name")
        visits  = p["visits"]
        ref     = visits[vi].get("referral_status", {}).get(therapy)
        if ref:
            ref["session_notes"]    = data.get("notes", "")
            ref["session_done"]     = data.get("done", False)
            ref["session_notes_at"] = datetime.utcnow().isoformat()
            visits[vi]["referral_status"][therapy] = ref
        patients.update_one({"id": pid},
                            {"$set": {"visits": visits,
                                      "updated_at": datetime.utcnow().isoformat()}})
        return ok()
    except PermissionError as e:
        return err(str(e), 401)


@app.route("/api/report/<pid>/<int:vi>")
def parent_report(pid, vi):
    try:
        p = get_db()["patients"].find_one({"id": pid})
        if not p: return err("Report not found", 404)
        if vi >= len(p["visits"]): return err("Visit not found", 404)
        visit    = p["visits"][vi]
        if not visit.get("report_shared"): return err("Report not yet shared", 403)
        result   = visit.get("result") or {}
        severity = result.get("severity", "Low")
        outcome  = {
            "Low":      "Your child's screening looks reassuring. No immediate concerns detected.",
            "Moderate": "Your child may benefit from some supportive therapies. Your doctor will explain the plan.",
            "High":     "Your child's screening suggests they need specialist support. Your doctor will discuss next steps.",
        }.get(severity, "Your doctor will discuss the results with you.")
        return ok({
            "child_name":  p["name"],
            "age":         p["age"],
            "parent_name": p.get("parent_name", ""),
            "doctor_name": visit.get("doctor_name", ""),
            "visit_date":  visit.get("date", ""),
            "outcome":     outcome,
            "severity":    severity,
            "therapies": [{
                "name":            t["name"],
                "parentSummary":   t.get("parentSummary", ""),
                "parentTip":       t.get("parentTip", ""),
                "priority":        t.get("priority", ""),
                "referralUrgency": t.get("referralUrgency", ""),
                "referTo":         t.get("referTo", ""),
                "booking":         (visit.get("referral_status") or {}).get(t["name"]),
            } for t in (result.get("therapies") or [])],
            "next_visit_date":  visit.get("next_visit_date"),
            "report_shared_at": visit.get("report_shared_at"),
        })
    except Exception as e:
        return err(str(e), 500)


# Entry point
if __name__ == "__main__":
    if db is not None:
        seed_db()
        print("[DB] Default users seeded")
    else:
        print("[WARN] Running WITHOUT database - login will not work")
    print(f"[SERVER] Starting on http://localhost:{PORT}")
    app.run(host="0.0.0.0", port=PORT, debug=False)
