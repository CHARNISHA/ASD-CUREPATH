import React, { useState, useEffect } from 'react';
import { HOSPITAL } from '../dataService';

const API = 'http://localhost:5000/api';

const S = { minHeight:'100vh', background:'#f0f4f8', fontFamily:'Inter,sans-serif' };
const C = { maxWidth:580, margin:'0 auto', padding:'20px 16px 40px' };

function Box({ children, style }) {
  return <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:16, padding:'20px', marginBottom:12, boxShadow:'0 1px 3px rgba(0,0,0,0.05)', ...style }}>{children}</div>;
}

function Label({ text, color='#64748b' }) {
  return <div style={{ fontSize:11, fontWeight:700, color, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:6 }}>{text}</div>;
}

// Appointment card shown to parent
function AppointmentCard({ therapyName, booking }) {
  const icons = {'ABA':'🧩','Speech':'💬','Sensory':'🌀','Occupational':'✋','Social':'👥','Developmental':'📋'};
  const icon  = Object.entries(icons).find(([k])=>therapyName.includes(k))?.[1]||'💊';
  const b     = booking.booking?.bookingDetails || booking.bookingDetails;
  const isOnline = b?.mode==='online';

  return (
    <div style={{ border:'1px solid #bfdbfe', borderRadius:12, overflow:'hidden', marginBottom:10 }}>
      {/* Title bar */}
      <div style={{ background:'#eff6ff', padding:'12px 14px', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid #bfdbfe' }}>
        <span style={{ fontSize:20 }}>{icon}</span>
        <div style={{ fontWeight:700, fontSize:14, color:'#1e40af' }}>{therapyName}</div>
        <span style={{ marginLeft:'auto', background:'#dbeafe', color:'#1d4ed8', padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:700 }}>
          {isOnline?'🖥 Online':'🏥 In-Person'}
        </span>
      </div>

      {/* Details */}
      <div style={{ padding:'14px', background:'#fff' }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10 }}>
          {[
            ['Therapist', b?.therapistName],
            ['Date',      new Date(b?.date).toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'long',year:'numeric'})],
            b?.slot ? ['Time', b.slot] : null,
            isOnline ? null : ['Department', b?.dept],
          ].filter(Boolean).map(([l,v])=>(
            <div key={l} style={{ background:'#f8fafc', borderRadius:8, padding:'8px 10px' }}>
              <div style={{ fontSize:11, color:'#94a3b8', marginBottom:2 }}>{l}</div>
              <div style={{ fontSize:13, fontWeight:600, color:'#0f172a' }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Instructions */}
        {isOnline ? (
          <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe', borderRadius:8, padding:'10px 12px', fontSize:13, color:'#1e40af', lineHeight:1.6 }}>
            📞 <strong>To get your video call link:</strong> Please call {HOSPITAL.phone} one day before the session. The link will be sent to your phone.
          </div>
        ) : (
          <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:8, padding:'10px 12px', fontSize:13, color:'#14532d', lineHeight:1.6 }}>
            📍 Please arrive <strong>10 minutes early</strong>. Go to <strong>{b?.dept}</strong> — {HOSPITAL.name}.
            <br/>Ask at reception if you need help finding the department.
          </div>
        )}
      </div>
    </div>
  );
}

// Home tip card
function HomeTipCard({ therapyName, tip }) {
  const [open, setOpen] = useState(false);
  const icons = {'ABA':'🧩','Speech':'💬','Sensory':'🌀','Occupational':'✋','Social':'👥','Developmental':'📋'};
  const icon  = Object.entries(icons).find(([k])=>therapyName.includes(k))?.[1]||'💊';
  return (
    <div style={{ border:'1px solid #bbf7d0', borderRadius:10, overflow:'hidden', marginBottom:8 }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'11px 14px', cursor:'pointer', background:'#f0fdf4' }} onClick={()=>setOpen(o=>!o)}>
        <span style={{ fontSize:18 }}>{icon}</span>
        <span style={{ fontWeight:600, fontSize:13, color:'#14532d', flex:1 }}>{therapyName}</span>
        <span style={{ fontSize:11, color:'#6b7280', transform:open?'rotate(180deg)':'none', display:'inline-block' }}>▼</span>
      </div>
      {open && (
        <div style={{ padding:'12px 14px', background:'#fff', borderTop:'1px solid #bbf7d0', fontSize:13, color:'#374151', lineHeight:1.7 }}>
          {tip}
        </div>
      )}
    </div>
  );
}

export default function ParentReport({ patientId, visitIndex }) {
  const [patient, setPatient] = useState(null);
  const [error,   setError]   = useState('');

  useEffect(() => {
    // Use public backend endpoint — no auth needed for parent report
    fetch(`${API}/report/${patientId}/${visitIndex}`)
      .then(r => r.json())
      .then(json => {
        if (!json.ok) {
          const e = json.error || '';
          if (e.includes('not yet shared') || e.includes('not shared')) setError('not_shared');
          else if (e.includes('not found') || e.includes('Not found')) setError('not_found');
          else setError('error');
          return;
        }
        setPatient(json.data);
      })
      .catch(() => setError('error'));
  }, [patientId, visitIndex]);

  // Error screens
  if (error) {
    const msg = error==='not_found'
      ? { icon:'🔍', title:'Report not found', body:'Please check the link your doctor sent you. If you think there is a mistake, call the hospital.' }
      : error==='not_shared'
      ? { icon:'⏳', title:'Report not ready yet', body:'Your doctor has not shared this report yet. You will receive it after your clinic appointment. Please wait or call the hospital.' }
      : { icon:'⚠️', title:'Something went wrong', body:'Please try again or call the hospital directly.' };
    return (
      <div style={S}><div style={C}>
        <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:20 }}>
          <div style={{ width:36,height:36,background:'#2563eb',borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17 }}>🧠</div>
          <div><div style={{ fontWeight:700,fontSize:14 }}>ASD CurePath</div><div style={{ fontSize:12,color:'#94a3b8' }}>{HOSPITAL.name}</div></div>
        </div>
        <Box style={{ textAlign:'center',padding:'36px 20px' }}>
          <div style={{ fontSize:40,marginBottom:12 }}>{msg.icon}</div>
          <div style={{ fontWeight:700,fontSize:17,marginBottom:10 }}>{msg.title}</div>
          <div style={{ color:'#475569',fontSize:14,lineHeight:1.7,marginBottom:16 }}>{msg.body}</div>
          <div style={{ background:'#f1f5f9',borderRadius:10,padding:'12px',fontSize:13,color:'#475569' }}>
            📞 <strong>{HOSPITAL.phone}</strong><br/>
            <span style={{ fontSize:12,color:'#94a3b8' }}>Mon–Sat · 9am–5pm</span>
          </div>
        </Box>
      </div></div>
    );
  }

  if (!patient) return <div style={S}><div style={C}><div style={{ textAlign:'center',padding:'60px 0',color:'#94a3b8' }}>Loading your report…</div></div></div>;

  // patient is now the public API response shape
  const level     = patient.severity || 'Low';
  const bookedT   = (patient.therapies||[]).filter(t=>t.booking?.status==='booked');
  const pendingT  = (patient.therapies||[]).filter(t=>!t.booking||t.booking?.status!=='booked');
  const allActive = patient.therapies || [];

  // Outcome message — simple, warm, no percentages
  const outcome =
    level==='High' ? {
      color:'#dc2626', bg:'#fef2f2', bd:'#fecaca',
      icon:'💙',
      headline:`Your doctor wants to start early support for ${patient.child_name}`,
      body:`The screening picked up some behavioral patterns that need attention. This is not a final diagnosis — it is an early signal. Starting the right support now will make a significant difference for ${patient.child_name}'s development. Your doctor is already taking the first steps.`,
      note:'Early support at this age leads to the best outcomes. You are doing the right thing by being here.'
    } : level==='Moderate' ? {
      color:'#b45309', bg:'#fffbeb', bd:'#fde68a',
      icon:'📋',
      headline:`A few areas need follow-up for ${patient.child_name}`,
      body:`The screening found some patterns worth monitoring. Your doctor recommends support and a follow-up visit to track progress. There is no need to worry - this is exactly why early screening is done.`,
      note:'Many children with these patterns respond very well to early support.'
    } : {
      color:'#059669', bg:'#f0fdf4', bd:'#bbf7d0',
      icon:'✅',
      headline:`${patient.child_name} is developing well`,
      body:`The screening found no significant concerns at this time. Keep attending regular check-ups so any changes can be identified early. Your attention to your child's development is making a difference.`,
      note:'Continue with the regular check-up schedule your doctor has recommended.'
    };

  const sharedVisits = [];

  const progressDesc = () => 'Progress tracked across visits.';

  return (
    <div style={S}>
      <div style={C}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, background:'#2563eb', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>🧠</div>
            <div>
              <div style={{ fontWeight:700, fontSize:14 }}>ASD CurePath</div>
              <div style={{ fontSize:12, color:'#94a3b8' }}>{HOSPITAL.name}</div>
            </div>
          </div>
          <div style={{ textAlign:'right', fontSize:12, color:'#94a3b8', lineHeight:1.5 }}>
            <div>{patient.visit_date ? new Date(patient.visit_date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'}) : ''}</div>
            <div>{patient.doctor_name}</div>
          </div>
        </div>

        {/* Child info bar */}
        <div style={{ background:'#fff', borderRadius:12, padding:'12px 16px', marginBottom:12, border:'1px solid #e2e8f0', display:'flex', gap:16, flexWrap:'wrap' }}>
          {[['Child',patient.child_name],[`Age`,`${patient.age} years`],['Visit','Screening Report']].map(([l,v])=>(
            <div key={l}>
              <div style={{ fontSize:11, color:'#94a3b8' }}>{l}</div>
              <div style={{ fontSize:14, fontWeight:600, color:'#0f172a' }}>{v}</div>
            </div>
          ))}
        </div>

        {/* ── SECTION 1: Main outcome ── */}
        <Box style={{ border:`1.5px solid ${outcome.bd}`, background:outcome.bg }}>
          <div style={{ fontSize:22, marginBottom:10 }}>{outcome.icon}</div>
          <div style={{ fontSize:18, fontWeight:700, color:outcome.color, marginBottom:10, lineHeight:1.35 }}>{outcome.headline}</div>
          <p style={{ fontSize:14, color:'#374151', lineHeight:1.75, margin:'0 0 12px' }}>{outcome.body}</p>
          <div style={{ background:'rgba(255,255,255,0.7)', borderRadius:8, padding:'10px 12px', fontSize:13, color:outcome.color, fontStyle:'italic' }}>
            💬 {outcome.note}
          </div>
        </Box>

        {/* Disclaimer — PROMINENT */}
        <div style={{ background:'#1e293b', borderRadius:12, padding:'14px 16px', marginBottom:12 }}>
          <div style={{ fontWeight:700, fontSize:13, color:'#fff', marginBottom:4 }}>⚠ Important — Please Read</div>
          <div style={{ fontSize:13, color:'#cbd5e1', lineHeight:1.7 }}>
            This is a <strong style={{ color:'#fff' }}>screening report</strong>, not a diagnosis. It identifies patterns that need attention — it does not confirm that {patient.name} has autism. Only a qualified doctor can make that diagnosis after a full evaluation. Please discuss all findings with {patient.doctor_name} at your next appointment.
          </div>
        </div>

        {/* ── SECTION 2: What was checked ── */}
        <Box>
          <Label text="What was checked at the clinic"/>
          {[
            { icon:'📝', show:true, title:'Behavioral questionnaire', body:`You answered 10 questions about ${patient.child_name}'s behavior at home. The doctor reviewed your responses.` },
            { icon:'👁️', show:false, title:'Eye movement recording', body:'' },
            { icon:'🧬', show:false, title:'Brain scan (MRI)', body:'' },
          ].filter(i=>i.show).map(item=>(
            <div key={item.title} style={{ display:'flex', gap:12, padding:'11px 0', borderBottom:'1px solid #f1f5f9' }}>
              <span style={{ fontSize:20, flexShrink:0 }}>{item.icon}</span>
              <div><div style={{ fontWeight:600, fontSize:13, marginBottom:3 }}>{item.title}</div><div style={{ fontSize:13, color:'#64748b', lineHeight:1.6 }}>{item.body}</div></div>
            </div>
          ))}
          <div style={{ fontSize:12, color:'#94a3b8', marginTop:10 }}>Assessed by {patient.doctor_name} · {patient.visit_date ? new Date(patient.visit_date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'}) : ''}</div>
        </Box>

        {/* ── SECTION 3: Booked appointments ── */}
        {bookedT.length>0 && (
          <Box>
            <Label text="📅 Your Booked Appointments" color="#1d4ed8"/>
            <p style={{ fontSize:13, color:'#475569', marginBottom:14, lineHeight:1.65 }}>
              Your doctor has already booked the following sessions for {patient.child_name}. Please do not miss these - early sessions are the most important.
            </p>
            {bookedT.map(t=>(
              <AppointmentCard key={t.name} therapyName={t.name} booking={t}/>
            ))}
          </Box>
        )}

        {/* ── SECTION 4: What to do at home ── */}
        {allActive.length>0 && (
          <Box>
            <Label text="💚 What you can do at home"/>
            <p style={{ fontSize:13, color:'#475569', marginBottom:14, lineHeight:1.65 }}>
              You do not need to wait for sessions to begin. Small things you do at home every day make a big difference for {patient.child_name}.
            </p>
            {allActive.map(t=>(
              <HomeTipCard key={t.name} therapyName={t.name} tip={t.parentTip}/>
            ))}
          </Box>
        )}

        {/* ── SECTION 5: Pending therapies (doctor will guide) ── */}
        {pendingT.length>0 && (
          <Box style={{ background:'#fffbeb', border:'1px solid #fde68a' }}>
            <Label text="Coming up — your doctor will guide you" color="#b45309"/>
            <p style={{ fontSize:13, color:'#78350f', marginBottom:12, lineHeight:1.65 }}>
              The following are also part of {patient.name}'s care plan. Your doctor will let you know when to start each one. You do not need to arrange these on your own.
            </p>
            {pendingT.map(t=>{
              const icons={'ABA':'🧩','Speech':'💬','Sensory':'🌀','Occupational':'✋','Social':'👥','Developmental':'📋'};
              const icon=Object.entries(icons).find(([k])=>t.name.includes(k))?.[1]||'💊';
              return (
                <div key={t.name} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', background:'#fff', borderRadius:9, marginBottom:8, border:'1px solid #fde68a' }}>
                  <span style={{ fontSize:18 }}>{icon}</span>
                  <div>
                    <div style={{ fontWeight:600, fontSize:13, color:'#78350f' }}>{t.name}</div>
                    <div style={{ fontSize:12, color:'#92400e' }}>{t.parentSummary}</div>
                  </div>
                </div>
              );
            })}
          </Box>
        )}

        {/* ── SECTION 6: Progress ── */}
        {sharedVisits.length>1 && (
          <Box>
            <Label text={`How ${patient.name} is progressing`}/>
            <p style={{ fontSize:13, color:'#475569', marginBottom:14, lineHeight:1.6 }}>
              Your doctor checks progress at every visit. Here is what has been observed:
            </p>
            {sharedVisits.map((v,i)=>{
              const level = v.result.severity;
              const dot   = level==='High'?'#dc2626':level==='Moderate'?'#b45309':'#059669';
              return (
                <div key={i} style={{ display:'flex', gap:14, paddingBottom:16, position:'relative' }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flexShrink:0 }}>
                    <div style={{ width:14, height:14, borderRadius:'50%', background:dot, border:'2px solid #fff', boxShadow:`0 0 0 2px ${dot}`, flexShrink:0 }}/>
                    {i<sharedVisits.length-1&&<div style={{ width:2, flex:1, background:'#e2e8f0', marginTop:4 }}/>}
                  </div>
                  <div style={{ paddingBottom:i<sharedVisits.length-1?8:0 }}>
                    <div style={{ fontWeight:600, fontSize:14, marginBottom:2 }}>
                      Visit {i+1} — {new Date(v.date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}
                    </div>
                    <div style={{ fontSize:13, color:'#64748b', marginBottom:4 }}>{progressDesc(v,i)}</div>
                    {v.visits?.[i]?.doctorNotes && (
                      <div style={{ fontSize:13, color:'#475569', fontStyle:'italic', background:'#f8fafc', padding:'8px 10px', borderRadius:8 }}>
                        "{v.visits[i].doctorNotes}"
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </Box>
        )}

        {/* ── SECTION 7: Next appointment with doctor ── */}
        {patient.next_visit_date && (
          <Box style={{ background:'#eff6ff', border:'1px solid #bfdbfe' }}>
            <Label text="📅 Your Next Visit with the Doctor" color="#1d4ed8"/>
            <div style={{ fontSize:16, fontWeight:700, color:'#1e40af', marginBottom:6 }}>
              {new Date(patient.next_visit_date).toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}
            </div>
            <div style={{ fontSize:13, color:'#3b82f6', marginBottom:10 }}>With {patient.doctor_name} · {HOSPITAL.name}</div>
            <div style={{ background:'#fff', borderRadius:8, padding:'10px 12px', fontSize:13, color:'#1e40af', lineHeight:1.65 }}>
              Before this visit, your doctor will send you a short questionnaire to fill about {patient.name}'s progress at home. Please fill it honestly — it helps the doctor understand how the therapy is working.
            </div>
          </Box>
        )}

        {/* ── SECTION 8: Contact ── */}
        <Box style={{ background:'#f8fafc' }}>
          <Label text="Questions? Contact Us"/>
          <div style={{ fontWeight:600, fontSize:14, color:'#0f172a', marginBottom:6 }}>{HOSPITAL.name}</div>
          <div style={{ fontSize:13, color:'#475569', lineHeight:1.9 }}>
            <div>📞 {HOSPITAL.phone}</div>
            <div>📍 {HOSPITAL.address}</div>
            <div style={{ color:'#94a3b8', fontSize:12, marginTop:4 }}>Monday – Saturday · 9am – 5pm</div>
          </div>
          <div style={{ marginTop:12, background:'#eff6ff', borderRadius:8, padding:'10px 12px', fontSize:13, color:'#1e40af' }}>
            If you need to <strong>reschedule an appointment</strong> or have any questions about this report — please call us directly. We are here to help.
          </div>
        </Box>

        {/* Footer */}
        <div style={{ textAlign:'center', fontSize:12, color:'#94a3b8', lineHeight:1.8, paddingTop:8 }}>
          This report was prepared by {patient.doctor_name}<br/>
          {HOSPITAL.name} · ASD CurePath System<br/>
          <span style={{ fontSize:11 }}>Screening tool — not a clinical diagnosis. Always consult your doctor.</span>
        </div>

      </div>
    </div>
  );
}
