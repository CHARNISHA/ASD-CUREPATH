import React, { useState } from 'react';
import { login, HOSPITAL, validateEmail } from '../dataService';
import { Spinner } from '../components/UI';

export default function Login({ onLogin }) {
  const [role, setRole]   = useState('doctor');
  const [email, setEmail] = useState('');
  const [pass,  setPass]  = useState('');
  const [err,   setErr]   = useState('');
  const [ld,    setLd]    = useState(false);
  const [showPass, setShowPass] = useState(false);

  const submit = async e => {
    e.preventDefault();
    if (!email.trim()) return setErr('Email address is required.');
    if (!validateEmail(email)) return setErr('Please enter a valid email address.');
    if (!pass.trim())  return setErr('Password is required.');
    setLd(true); setErr('');
    try {
      const u = await login(email.trim(), pass);
      if (u.role !== role) { setErr(`This account is registered as ${u.role}. Please select the correct role.`); setLd(false); return; }
      onLogin(u);
    } catch(er) { setErr(er.message); }
    setLd(false);
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', background:'#f0f4f8' }}>

      {/* Left panel — Login form */}
      <div style={{ width:480, flexShrink:0, background:'#fff', display:'flex', flexDirection:'column', justifyContent:'center', padding:'48px 52px', boxShadow:'2px 0 20px rgba(0,0,0,0.06)' }}>
        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:48 }}>
          <div style={{ width:42, height:42, background:'#1d4ed8', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>🧠</div>
          <div>
            <div style={{ fontFamily:'Bricolage Grotesque,sans-serif', fontWeight:800, color:'#0f172a', fontSize:18, lineHeight:1.1 }}>ASD CurePath</div>
            <div style={{ fontSize:12, color:'#94a3b8', marginTop:1 }}>{HOSPITAL.name}</div>
          </div>
        </div>

        <h1 style={{ fontFamily:'Bricolage Grotesque,sans-serif', fontWeight:700, fontSize:26, color:'#0f172a', marginBottom:6 }}>Sign in to your account</h1>
        <p style={{ fontSize:14, color:'#64748b', marginBottom:32, lineHeight:1.5 }}>Access the ASD screening and monitoring system.<br/>Contact your administrator for login credentials.</p>

        {/* Role selector */}
        <div style={{ marginBottom:24 }}>
          <label style={{ display:'block', fontSize:13, fontWeight:600, color:'#374151', marginBottom:8 }}>I am signing in as</label>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
            {[['doctor','👨‍⚕️','Doctor'],['therapist','🧑‍⚕️','Therapist'],['admin','🏥','Admin']].map(([r,icon,label])=>(
              <button key={r} type="button" onClick={()=>{ setRole(r); setEmail(''); setPass(''); setErr(''); }} style={{ padding:'10px 6px', borderRadius:9, border:`2px solid ${role===r?'#1d4ed8':'#e2e8f0'}`, background:role===r?'#eff6ff':'#fff', color:role===r?'#1d4ed8':'#6b7280', fontFamily:'Inter,sans-serif', fontWeight:600, fontSize:13, cursor:'pointer', transition:'all 0.15s', display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                <span style={{ fontSize:18 }}>{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submit}>
          {/* Email */}
          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:600, color:'#374151', marginBottom:6 }}>Email Address</label>
            <input
              type="text" value={email}
              onChange={e=>{ setEmail(e.target.value); setErr(''); }}
              placeholder="your.name@hospital.com"
              autoComplete="username"
              style={{ width:'100%', padding:'11px 14px', border:`1.5px solid ${err&&!email?'#dc2626':'#e2e8f0'}`, borderRadius:9, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', boxSizing:'border-box', transition:'border-color 0.15s', background:'#fff' }}
              onFocus={e=>e.target.style.borderColor='#1d4ed8'}
              onBlur={e=>e.target.style.borderColor=err&&!email?'#dc2626':'#e2e8f0'}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom:err?8:24 }}>
            <label style={{ display:'block', fontSize:13, fontWeight:600, color:'#374151', marginBottom:6 }}>Password</label>
            <div style={{ position:'relative' }}>
              <input
                type={showPass?'text':'password'} value={pass}
                onChange={e=>{ setPass(e.target.value); setErr(''); }}
                placeholder="Enter your password"
                autoComplete="current-password"
                style={{ width:'100%', padding:'11px 44px 11px 14px', border:`1.5px solid ${err&&!pass?'#dc2626':'#e2e8f0'}`, borderRadius:9, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', boxSizing:'border-box', background:'#fff' }}
                onFocus={e=>e.target.style.borderColor='#1d4ed8'}
                onBlur={e=>e.target.style.borderColor=err&&!pass?'#dc2626':'#e2e8f0'}
              />
              <button type="button" onClick={()=>setShowPass(s=>!s)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#94a3b8', fontSize:13 }}>
                {showPass?'Hide':'Show'}
              </button>
            </div>
          </div>

          {/* Error */}
          {err && (
            <div style={{ background:'#fef2f2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 14px', color:'#dc2626', fontSize:13, marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>
              ⚠ {err}
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={ld} style={{ width:'100%', padding:'12px', background:ld?'#93c5fd':'#1d4ed8', border:'none', borderRadius:9, color:'#fff', fontFamily:'Inter,sans-serif', fontWeight:600, fontSize:15, cursor:ld?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'background 0.15s' }}>
            {ld?<><Spinner/>Signing in…</>:'Sign In →'}
          </button>
        </form>

        {/* Footer */}
        <div style={{ marginTop:32, paddingTop:24, borderTop:'1px solid #f1f5f9', fontSize:12, color:'#94a3b8', lineHeight:1.7 }}>
          <strong style={{ color:'#475569' }}>Need help?</strong><br/>
          Contact your hospital IT administrator or call {HOSPITAL.phone}
        </div>
      </div>

      {/* Right panel — Hospital branding */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'center', padding:'60px', background:'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #1d4ed8 100%)', position:'relative', overflow:'hidden' }}>
        {/* Background circles */}
        <div style={{ position:'absolute', top:-100, right:-100, width:400, height:400, borderRadius:'50%', background:'rgba(255,255,255,0.03)', pointerEvents:'none' }}/>
        <div style={{ position:'absolute', bottom:-150, left:-50, width:500, height:500, borderRadius:'50%', background:'rgba(255,255,255,0.02)', pointerEvents:'none' }}/>

        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ fontSize:12, fontWeight:700, color:'#60a5fa', letterSpacing:'0.15em', textTransform:'uppercase', marginBottom:16 }}>{HOSPITAL.name}</div>
          <h2 style={{ fontFamily:'Bricolage Grotesque,sans-serif', color:'#fff', fontSize:36, fontWeight:800, lineHeight:1.2, marginBottom:20 }}>
            AI-Powered Early<br/>ASD Diagnosis &<br/>Progress Monitoring
          </h2>
          <p style={{ color:'#94a3b8', fontSize:15, lineHeight:1.8, marginBottom:40, maxWidth:380 }}>
            A multimodal clinical system combining behavioral screening, eye-tracking analysis, and brain scan interpretation to support early autism detection.
          </p>

          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:40 }}>
            {[['92.3%','Diagnostic Accuracy'],['89%','Sensitivity'],['70%','Time Reduction']].map(([v,l])=>(
              <div key={l} style={{ background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, padding:'16px' }}>
                <div style={{ fontFamily:'Bricolage Grotesque,sans-serif', fontWeight:800, fontSize:24, color:'#fff', marginBottom:4 }}>{v}</div>
                <div style={{ fontSize:12, color:'#64748b' }}>{l}</div>
              </div>
            ))}
          </div>

          {/* Feature list */}
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {[
              'Behavioral screening (A1–A10) + genetic markers',
              'Eye tracking — EAR, MAR, Blink Frequency analysis',
              'Structural MRI brain scan interpretation',
              'Explainable AI with SHAP feature analysis',
              'Therapy referral with therapist allocation',
              'Progress monitoring across multiple visits',
            ].map(f=>(
              <div key={f} style={{ display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ width:6, height:6, borderRadius:'50%', background:'#60a5fa', flexShrink:0 }}/>
                <span style={{ fontSize:13, color:'#cbd5e1' }}>{f}</span>
              </div>
            ))}
          </div>

          {/* Quote */}
          <div style={{ marginTop:40, padding:'16px 20px', background:'rgba(255,255,255,0.05)', borderLeft:'3px solid #3b82f6', borderRadius:'0 8px 8px 0' }}>
            <p style={{ fontSize:13, color:'#94a3b8', fontStyle:'italic', lineHeight:1.7, margin:0 }}>
              "Early detection and intervention in ASD leads to significantly better developmental outcomes for children."
            </p>
            <div style={{ fontSize:12, color:'#64748b', marginTop:6 }}>— ASD CurePath Research Initiative, 2024</div>
          </div>
        </div>
      </div>
    </div>
  );
}
