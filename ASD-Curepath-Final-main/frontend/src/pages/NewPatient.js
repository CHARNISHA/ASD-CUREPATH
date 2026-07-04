import React, { useState, useContext } from 'react';
import { createPatient, validateName, validateEmail, validatePhone, validateAge } from '../dataService';
import { AuthCtx } from '../App';
import Layout from '../components/Layout';
import { Card, Btn, PageHeader, Divider } from '../components/UI';

function Field({ label, required, hint, error, children }) {
  return (
    <div style={{ marginBottom:16 }}>
      <label style={{ display:'block', fontWeight:500, fontSize:13, color:'#374151', marginBottom:4 }}>
        {label}{required&&<span style={{ color:'#dc2626', marginLeft:2 }}>*</span>}
      </label>
      {hint&&<div style={{ fontSize:11, color:'var(--muted)', marginBottom:4 }}>{hint}</div>}
      {children}
      {error&&<div style={{ fontSize:12, color:'#dc2626', marginTop:4 }}>⚠ {error}</div>}
    </div>
  );
}

const inp = (hasErr) => ({ width:'100%', padding:'9px 12px', border:`1.5px solid ${hasErr?'#dc2626':'#d1d5db'}`, borderRadius:8, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', boxSizing:'border-box', background:'#fff' });

export default function NewPatient({ nav }) {
  const { user } = useContext(AuthCtx);
  const [form, setForm] = useState({ name:'', age:'', gender:'male', familyHistory:'no', geneticMarkers:'unknown', parentName:'', parentPhone:'', parentEmail:'' });
  const [errors,  setErrors]  = useState({});
  const [created, setCreated] = useState(null);
  const [copied,  setCopied]  = useState(false);

  const set = (k,v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:''})); };

  const validate = () => {
    const e={};
    if (!form.name.trim())              e.name='Patient name is required.';
    else if (!validateName(form.name))  e.name='Name should not contain numbers.';
    if (!form.age)                      e.age='Age is required.';
    else if (!validateAge(form.age))    e.age='Age must be between 1 and 18.';
    if (!form.parentName.trim())        e.parentName='Parent/caregiver name is required.';
    else if (!validateName(form.parentName)) e.parentName='Name should not contain numbers.';
    if (form.parentPhone && !validatePhone(form.parentPhone)) e.parentPhone='Please enter a valid phone number.';
    if (form.parentEmail && !validateEmail(form.parentEmail)) e.parentEmail='Please enter a valid email address.';
    setErrors(e); return Object.keys(e).length===0;
  };

  const submit = () => {
    if (!validate()) return;
    createPatient({...form, age:parseInt(form.age)}, user)
      .then(p => setCreated(p))
      .catch(e => setErrors({general:e.message}));
  };

  const base     = `${window.location.origin}${window.location.pathname}`;
  const formLink = created ? `${base}#/form/${created.activeFormToken}` : '';

  const copyLink = () => {
    navigator.clipboard.writeText(formLink);
    setCopied(true);
    setTimeout(()=>setCopied(false), 3000);
  };

  if (created) return (
    <Layout nav={nav} active="doctor">
      <div className="anim" style={{ maxWidth:600 }}>
        <PageHeader title="Patient Created" subtitle="Share the questionnaire link with the parent" back="Back to Dashboard" onBack={()=>nav('doctor')}/>
        <Card>
          <div style={{ textAlign:'center', padding:'8px 0 20px' }}>
            <div style={{ fontSize:44, marginBottom:12 }}>✅</div>
            <div style={{ fontWeight:700, fontSize:18, marginBottom:4 }}>{created.name}</div>
            <div style={{ color:'var(--text2)', fontSize:14 }}>Age {created.age} · {created.gender}</div>
          </div>
          <Divider/>
          <div style={{ fontWeight:600, fontSize:14, marginBottom:8 }}>📱 Send this link to the parent</div>
          <div style={{ color:'var(--text2)', fontSize:13, marginBottom:12, lineHeight:1.6 }}>
            Share with <strong>{created.parentName}</strong>. They will answer 10 questions about {created.name}'s behavior at home.
          </div>
          <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:10, padding:'12px 14px', fontFamily:'monospace', fontSize:12, color:'var(--blue)', wordBreak:'break-all', marginBottom:10 }}>
            {formLink}
          </div>
          <div style={{ display:'flex', gap:8, marginBottom:20 }}>
            <Btn variant="ghost" size="sm" onClick={copyLink}>
              {copied ? '✓ Copied!' : '📋 Copy Link'}
            </Btn>
            {created.parentPhone && (
              <Btn variant="ghost" size="sm" onClick={()=>window.open(`https://wa.me/${created.parentPhone.replace(/\D/g,'')}?text=${encodeURIComponent(`Please fill this form for ${created.name}: ${formLink}`)}`)}>
                📲 WhatsApp
              </Btn>
            )}
            {created.parentPhone && (
              <Btn variant="ghost" size="sm" onClick={()=>window.open(`sms:${created.parentPhone.replace(/\D/g,'')}?body=${encodeURIComponent(`Please fill this form for ${created.name}: ${formLink}`)}`)}>
                📱 SMS
              </Btn>
            )}
          </div>
          <Divider/>
          <div style={{ background:'var(--blue-lt)', border:'1px solid var(--blue-bd)', borderRadius:10, padding:'12px 14px', fontSize:13, color:'#1e40af', marginBottom:20, lineHeight:1.65 }}>
            <strong>Next steps:</strong> Once the parent submits the form, you can upload clinical data and run the AI analysis.
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <Btn onClick={()=>nav('patient',{patient:created})}>View Patient →</Btn>
            <Btn variant="ghost" onClick={()=>nav('doctor')}>Back to Dashboard</Btn>
          </div>
        </Card>
      </div>
    </Layout>
  );

  return (
    <Layout nav={nav} active="doctor">
      <div className="anim" style={{ maxWidth:640 }}>
        <PageHeader title="New Patient" subtitle="Register a new patient for ASD screening" back="Back to Dashboard" onBack={()=>nav('doctor')}/>
        <Card>
          <div style={{ fontWeight:600, fontSize:13, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:14 }}>Child's Information</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <Field label="Full Name" required error={errors.name}>
              <input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Child's full name" autoComplete="off" style={inp(errors.name)}/>
            </Field>
            <Field label="Age (years)" required error={errors.age} hint="Must be between 1 and 18">
              <input type="number" min={1} max={18} value={form.age} onChange={e=>set('age',e.target.value)} placeholder="e.g. 4" style={inp(errors.age)}/>
            </Field>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <Field label="Gender" required>
              <select value={form.gender} onChange={e=>set('gender',e.target.value)} style={{...inp(false),cursor:'pointer'}}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Family History of ASD?" hint="Parent, sibling or close relative">
              <select value={form.familyHistory} onChange={e=>set('familyHistory',e.target.value)} style={{...inp(false),cursor:'pointer'}}>
                <option value="no">No known family history</option>
                <option value="yes">Yes — family member has ASD</option>
                <option value="unknown">Not sure / Unknown</option>
              </select>
            </Field>
          </div>
          <Field label="Genetic Markers / Known Genetic Risk?" hint="Fragile X, PTEN, SHANK3 mutations etc. — encoded as binary features in AI model">
            <select value={form.geneticMarkers} onChange={e=>set('geneticMarkers',e.target.value)} style={{...inp(false),cursor:'pointer'}}>
              <option value="unknown">Not tested / Unknown</option>
              <option value="yes">Yes — known genetic risk variant identified</option>
              <option value="no">No — genetic testing normal</option>
            </select>
          </Field>
          <Divider/>
          <div style={{ fontWeight:600, fontSize:13, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:14 }}>Parent / Caregiver Contact</div>
          <Field label="Parent / Caregiver Name" required error={errors.parentName}>
            <input value={form.parentName} onChange={e=>set('parentName',e.target.value)} placeholder="e.g. Mrs. Priya Sharma" autoComplete="off" style={inp(errors.parentName)}/>
          </Field>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
            <Field label="Phone Number" error={errors.parentPhone} hint="Used for WhatsApp and SMS sharing">
              <input value={form.parentPhone} onChange={e=>set('parentPhone',e.target.value)} placeholder="+91 98765 43210" style={inp(errors.parentPhone)}/>
            </Field>
            <Field label="Email Address" error={errors.parentEmail}>
              <input type="email" value={form.parentEmail} onChange={e=>set('parentEmail',e.target.value)} placeholder="parent@email.com" style={inp(errors.parentEmail)}/>
            </Field>
          </div>
          {errors.general && <div style={{ background:'var(--red-lt)',border:'1px solid var(--red-bd)',borderRadius:8,padding:'10px 14px',color:'var(--red)',fontSize:13,marginBottom:14 }}>⚠ {errors.general}</div>}
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
            <Btn variant="ghost" onClick={()=>nav('doctor')}>Cancel</Btn>
            <Btn onClick={submit}>Create Patient & Get Link →</Btn>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
