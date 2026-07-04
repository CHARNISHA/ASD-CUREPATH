// ─── ASD CurePath — Data Service v2 (MongoDB Atlas Backend) ──────────────────
// Drop-in replacement for the original localStorage dataService.
// All original function signatures preserved exactly.
// All data now stored in MongoDB Atlas via Flask backend.

const API = 'http://localhost:5000/api';

// ── Token storage ─────────────────────────────────────────────────────────────
function getToken()  { return sessionStorage.getItem('asd_token') || ''; }
function _setToken(t){ if (t) sessionStorage.setItem('asd_token', t); else sessionStorage.removeItem('asd_token'); }

// ── Core fetch helpers ────────────────────────────────────────────────────────
async function _fetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Request failed');
  return json.data;
}
async function _json(path, method = 'GET', body = null) {
  return _fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

// ── Hospital constant (same as original) ──────────────────────────────────────
export const HOSPITAL = {
  name:    'ASD CurePath Hospital',
  address: 'No. 12, Health Nagar, Chennai - 600001',
  phone:   '+91 44 2345 6789',
  departments: {
    behavioral: { name:'Behavioral Therapy Unit',     floor:'2nd Floor, Block B', ext:'Ext. 2045', hours:'Mon–Sat, 9am–5pm' },
    speech:     { name:'Speech & Language Therapy',   floor:'3rd Floor, Block A', ext:'Ext. 3012', hours:'Mon–Fri, 9am–4pm'  },
    sensory:    { name:'Occupational Therapy Unit',   floor:'2nd Floor, Block C', ext:'Ext. 2067', hours:'Mon–Sat, 8am–4pm'  },
    social:     { name:'Child Psychology Department', floor:'4th Floor, Block B', ext:'Ext. 4023', hours:'Mon–Fri, 10am–5pm' },
  },
  timeSlots: ['9:00 AM','10:00 AM','11:00 AM','2:00 PM','3:00 PM','4:00 PM'],
};

const DAY_ORDER = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export function sortDays(days) {
  return [...(days||[])].sort((a,b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
}

// ── Validation (same as original) ─────────────────────────────────────────────
export function validateEmail(e)    { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
export function validatePhone(p)    { return !p || /^[+\d\s\-()]{7,15}$/.test(p); }
export function validateName(n)     { return n && n.trim().length >= 2 && !/\d/.test(n); }
export function validatePassword(p) { return p && p.length >= 6; }
export function validateAge(a)      { const n = parseInt(a); return !isNaN(n) && n >= 1 && n <= 18; }

// ── Normalise backend snake_case → camelCase for all original pages ───────────
function _normUser(u) {
  if (!u) return u;
  return {
    ...u,
    isActive:      u.is_active      ?? u.isActive      ?? true,
    availableDays: sortDays(u.available_days ?? u.availableDays ?? []),
    sessionToken:  u.session_token  ?? u.sessionToken,
    createdAt:     u.created_at     ?? u.createdAt,
  };
}

function _normPatient(p) {
  if (!p) return p;
  return {
    ...p,
    parentName:         p.parent_name          ?? p.parentName         ?? '',
    parentPhone:        p.parent_phone         ?? p.parentPhone        ?? '',
    parentEmail:        p.parent_email         ?? p.parentEmail        ?? '',
    familyHistory:      p.family_history       ?? p.familyHistory      ?? 'no',
    geneticMarkers:     p.genetic_markers      ?? p.geneticMarkers     ?? 'unknown',
    assignedDoctor:     p.assigned_doctor      ?? p.assignedDoctor     ?? '',
    assignedDoctorName: p.assigned_doctor_name ?? p.assignedDoctorName ?? '',
    hospitalName:       p.hospital_name        ?? p.hospitalName       ?? HOSPITAL.name,
    activeFormToken:    p.active_form_token    ?? p.activeFormToken    ?? '',
    createdAt:          p.created_at           ?? p.createdAt          ?? '',
    updatedAt:          p.updated_at           ?? p.updatedAt          ?? '',
    visits: (p.visits || []).map(_normVisit),
  };
}

function _normVisit(v) {
  if (!v) return v;
  return {
    ...v,
    doctorId:        v.doctor_id         ?? v.doctorId         ?? '',
    doctorName:      v.doctor_name       ?? v.doctorName       ?? '',
    formToken:       v.form_token        ?? v.formToken        ?? '',
    formSubmitted:   v.form_submitted    ?? v.formSubmitted    ?? false,
    formSubmittedAt: v.form_submitted_at ?? v.formSubmittedAt  ?? null,
    eyeTracking:     _normEye(v.eye_tracking  ?? v.eyeTracking),
    mriScan:         _normMri(v.mri_scan      ?? v.mriScan),
    clinicalNotes:   v.clinical_notes    ?? v.clinicalNotes    ?? '',
    doctorNotes:     v.doctor_notes      ?? v.doctorNotes      ?? '',
    referralStatus:  _normReferrals(v.referral_status ?? v.referralStatus),
    reportShared:    v.report_shared     ?? v.reportShared     ?? false,
    reportSharedAt:  v.report_shared_at  ?? v.reportSharedAt   ?? null,
    nextVisitDate:   v.next_visit_date   ?? v.nextVisitDate    ?? null,
    lastSharedReferralCount: v.last_shared_referral_count ?? v.lastSharedReferralCount ?? 0,
  };
}

function _normEye(e) {
  if (!e) return { uploaded:false, fileName:null, EAR:null, MAR:null, blinkFrequency:null };
  return { ...e, uploaded: e.uploaded ?? false, fileName: e.file_name ?? e.fileName ?? null };
}
function _normMri(m) {
  if (!m) return { uploaded:false, fileName:null, brainVolumeIndex:null };
  return { ...m, uploaded: m.uploaded ?? false, fileName: m.file_name ?? m.fileName ?? null };
}
function _normReferrals(r) {
  if (!r) return {};
  const out = {};
  for (const [k, v] of Object.entries(r)) {
    out[k] = {
      ...v,
      bookingDetails: _normBooking(v.booking_details ?? v.bookingDetails),
      sessionNotes:   v.session_notes ?? v.sessionNotes  ?? '',
      sessionDone:    v.session_done  ?? v.sessionDone   ?? false,
    };
  }
  return out;
}
function _normBooking(b) {
  if (!b) return b;
  return {
    ...b,
    therapistId:   b.therapistId   ?? b.therapist_id   ?? '',
    therapistName: b.therapistName ?? b.therapist_name ?? '',
    therapistQual: b.therapistQual ?? b.therapist_qual ?? '',
  };
}

// ── Auth ───────────────────────────────────────────────────────────────────────
// Original pages call login() synchronously — we make it async and the pages
// that call it already use try/catch. Login.js calls onLogin(u) after await.
export async function login(email, password) {
  const data = await _json('/auth/login', 'POST', { email, password });
  _setToken(data.session_token);
  return _normUser(data);
}

// getSession is called in App.js — we return a Promise so App.js can .then() it
export function getSession() {
  if (!getToken()) return Promise.resolve(null);
  return _fetch('/auth/me')
    .then(d => _normUser(d))
    .catch(() => { _setToken(null); return null; });
}

export function logout() {
  _setToken(null);
  _fetch('/auth/logout', { method: 'POST' }).catch(() => {});
}

// ── Users ──────────────────────────────────────────────────────────────────────
export function getDoctors() {
  return _fetch('/users?role=doctor').then(d => (d || []).map(_normUser));
}

export function getTherapists() {
  // Use /users endpoint so admin sees ALL therapists including inactive ones
  return _fetch('/users?role=therapist').then(d => (d || []).map(_normUser));
}

export function getTherapistsByDept(dept) {
  return _fetch(`/therapists?department=${dept}`).then(d => (d || []).map(_normUser));
}

export function getAvailableTherapists(dept, dateStr) {
  // active_only=1 ensures only active therapists shown when doctors book sessions
  return _fetch(`/therapists?department=${dept}&date=${dateStr}&active_only=1`).then(d => (d || []).map(_normUser));
}

export function addDoctor(formData) {
  if (!validateName(formData.name))         throw new Error('Please enter a valid full name (no numbers).');
  if (!validateEmail(formData.email))       throw new Error('Please enter a valid email address.');
  if (!validatePassword(formData.password)) throw new Error('Password must be at least 6 characters.');
  if (formData.phone && !validatePhone(formData.phone)) throw new Error('Please enter a valid phone number.');
  return _json('/users', 'POST', { ...formData, role: 'doctor' }).then(_normUser);
}

export function addTherapist(formData) {
  if (!validateName(formData.name))         throw new Error('Please enter a valid full name (no numbers).');
  if (!validateEmail(formData.email))       throw new Error('Please enter a valid email address.');
  if (!validatePassword(formData.password)) throw new Error('Password must be at least 6 characters.');
  if (formData.phone && !validatePhone(formData.phone)) throw new Error('Please enter a valid phone number.');
  return _json('/users', 'POST', { ...formData, role: 'therapist' }).then(_normUser);
}

export function editUser(id, data) {
  // Normalise availableDays → available_days so the backend update_user route handles it
  const payload = { ...data };
  if (payload.availableDays !== undefined) {
    payload.available_days = payload.availableDays;
    delete payload.availableDays;
  }
  return _json(`/users/${id}`, 'PUT', payload);
}

export function toggleUser(id) {
  return _fetch(`/users/${id}/toggle`, { method: 'POST' });
}

export function deleteUser(id) {
  return _fetch(`/users/${id}`, { method: 'DELETE' });
}

// ── Stats ──────────────────────────────────────────────────────────────────────
export function getStats() {
  return _fetch('/stats');
}

// ── Patients ───────────────────────────────────────────────────────────────────
export function getPatients(doctorId, role) {
  return _fetch('/patients').then(d => (d || []).map(_normPatient));
}

export function getPatient(id) {
  return _fetch(`/patients/${id}`).then(_normPatient);
}

export function getPatientByToken(token) {
  // Public — no auth
  return fetch(`${API}/form/${token}`)
    .then(r => r.json())
    .then(json => {
      if (!json.ok) return null;
      // Return shape matching original: { name, visits:[{formSubmitted}], activeFormToken }
      const d = json.data;
      if (d.already_submitted) {
        return { name: d.child_name, activeFormToken: token, visits: [{ formSubmitted: true }] };
      }
      return { name: d.child_name, age: d.age, activeFormToken: token, visits: [{ formSubmitted: false }] };
    })
    .catch(() => null);
}

export function createPatient(data, doctor) {
  if (!validateName(data.name))       throw new Error('Patient name must be valid (no numbers).');
  if (!validateAge(data.age))         throw new Error('Age must be between 1 and 18.');
  if (!validateName(data.parentName)) throw new Error('Parent name must be valid (no numbers).');
  if (data.parentPhone && !validatePhone(data.parentPhone)) throw new Error('Please enter a valid phone number.');
  if (data.parentEmail && !validateEmail(data.parentEmail)) throw new Error('Please enter a valid email address.');
  return _json('/patients', 'POST', {
    name:            data.name,
    age:             data.age,
    gender:          data.gender,
    family_history:  data.familyHistory || 'no',
    genetic_markers: data.geneticMarkers || 'unknown',
    parent_name:     data.parentName,
    parent_phone:    data.parentPhone || '',
    parent_email:    data.parentEmail || '',
  }).then(_normPatient);
}

export function submitParentForm(token, responses) {
  return fetch(`${API}/form/${token}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ responses }),
  })
    .then(r => r.json())
    .then(json => { if (!json.ok) throw new Error(json.error || 'Submission failed'); return json.data; });
}

export function analyzePatient(patientId, { eyeFile, mriFile, clinicalNotes }) {
  const form = new FormData();
  if (eyeFile)       form.append('eye_file',       eyeFile);
  if (mriFile)       form.append('mri_file',        mriFile);
  if (clinicalNotes) form.append('clinical_notes',  clinicalNotes);
  const token = getToken();
  return fetch(`${API}/patients/${patientId}/analyze`, {
    method:  'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body:    form,
  })
    .then(r => r.json())
    .then(json => { if (!json.ok) throw new Error(json.error || 'Analysis failed'); return _normPatient(json.data); });
}

export function updateReferralStatus(patientId, visitIndex, therapyName, status, bookingDetails) {
  return _json(`/patients/${patientId}/referral`, 'PUT', {
    visit_index:     visitIndex,
    therapy_name:    therapyName,
    status,
    booking_details: bookingDetails,
  }).then(_normPatient);
}

export function updateDoctorNotes(patientId, visitIndex, notes) {
  return _json(`/patients/${patientId}/doctor-notes`, 'PUT', {
    visit_index: visitIndex,
    notes,
  }).then(_normPatient);
}

export function shareReport(patientId, visitIndex) {
  return _json(`/patients/${patientId}/share-report`, 'POST', {
    visit_index: visitIndex,
  }).then(_normPatient);
}

export function scheduleFollowup(patientId, nextVisitDate, doctor) {
  return _json(`/patients/${patientId}/schedule-followup`, 'POST', {
    next_visit_date: nextVisitDate,
  }).then(_normPatient);
}

export function deletePatient(id) {
  return _fetch(`/patients/${id}`, { method: 'DELETE' });
}

// ── Therapist sessions ─────────────────────────────────────────────────────────
export function getTherapistSessions(therapistId) {
  return _fetch('/therapist/sessions').then(sessions =>
    (sessions || []).map(s => ({
      ...s,

      patientId:   s.patient_id ?? s.patientId,
      patientName: s.patient_name ?? s.patientName,
      patientAge:  s.patient_age ?? s.patientAge,

      // 🔥 ADD THESE (MAIN FIX)
      parentName:  s.parent_name ?? s.parentName ?? "N/A",
      parentPhone: s.parent_phone ?? s.parentPhone ?? "N/A",

      doctorName:  s.doctor_name ?? s.doctorName ?? "N/A",

      diagnosis:   s.diagnosis ?? s.severity ?? "N/A",
      severity:    s.severity ?? "N/A",

      visitIndex:  s.visit_index ?? s.visitIndex,

      sessionNotes: s.session_notes ?? s.sessionNotes ?? '',
      sessionDone:  s.session_done ?? s.sessionDone ?? false,

      bookingDetails: _normBooking(s.booking_details ?? s.bookingDetails),

      riskScore: s.risk_score ?? s.riskScore ?? "N/A",
    }))
  );
}

export function addSessionNotes(patientId, visitIndex, therapyName, notes, done) {
  return _json(`/patients/${patientId}/session-notes`, 'PUT', {
    visit_index:  visitIndex,
    therapy_name: therapyName,
    notes,
    done,
  });
}

// ── runAI — kept for ParentReport which imports it directly ───────────────────
// ParentReport fetches from backend directly so this is just a stub
export function runAI(params) {
  console.warn('runAI called on frontend — should use backend /api/patients/:id/analyze instead');
  return null;
}
