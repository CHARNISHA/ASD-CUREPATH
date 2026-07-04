import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { analyzePatient, shareReport, getPatient, updateReferralStatus, updateDoctorNotes, getAvailableTherapists, HOSPITAL } from '../dataService';
import Layout from '../components/Layout';
import { Card, Btn, Badge, PageHeader, Divider, Spinner } from '../components/UI';

const QUESTIONS = [
  {id:'A1', text:'Makes eye contact'},
  {id:'A2', text:'Responds to name'},
  {id:'A3', text:'Points to show interest'},
  {id:'A4', text:'Engages in pretend play'},
  {id:'A5', text:'Uses gestures'},
  {id:'A6', text:'Shows interest in other children'},
  {id:'A7', text:'Follows when you point'},
  {id:'A8', text:'Unusual attachment to objects'},
  {id:'A9', text:'Repeats words/phrases unusually'},
  {id:'A10',text:'Unusual sensory reactions'},
];
const RISK_MAP = {A1:'no',A2:'no',A3:'no',A4:'no',A5:'no',A6:'no',A7:'no',A8:'yes',A9:'yes',A10:'yes'};

function sc(s)  { return s==='High'?'red':s==='Moderate'?'amber':'green'; }
function scC(s) { return s==='High'?'var(--red)':s==='Moderate'?'var(--amber)':'var(--green)'; }

// ── Booking panel ──────────────────────────────────────────────────────────────
function BookingPanel({ therapy, mode, patient, onConfirm, onClose }) {
  const [selectedDate,      setSelectedDate]      = useState('');
  const [selectedTherapist, setSelectedTherapist] = useState('');
  const [selectedSlot,      setSelectedSlot]      = useState('');
  const dept = HOSPITAL.departments[therapy.department]||HOSPITAL.departments.behavioral;

  const today = new Date();
  const dates = Array.from({length:7},(_,i)=>{
    const d=new Date(today); d.setDate(today.getDate()+i+1);
    return { value:d.toISOString().split('T')[0], label:d.toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short'}), day:d.toLocaleDateString('en-US',{weekday:'short'}) };
  });

  const [availableTherapists, setAvailableTherapists] = useState([]);
  useEffect(() => {
    if (selectedDate) {
      getAvailableTherapists(therapy.department, selectedDate).then(setAvailableTherapists).catch(()=>setAvailableTherapists([]));
    } else {
      setAvailableTherapists([]);
    }
  }, [selectedDate]);

  const canConfirm = selectedDate && selectedTherapist && (mode==='inperson' || selectedSlot);
  const therapist  = availableTherapists.find(t=>t.id===selectedTherapist);

  const confirm = () => {
  if (!canConfirm) return;

  const latestVisit = patient?.visits?.length
    ? patient.visits[patient.visits.length - 1]
    : null;

  onConfirm({
    mode,
    date: new Date(selectedDate).toISOString(),
    slot: selectedSlot || "Not specified",
    dept: dept.name,

    therapistId: selectedTherapist,
    therapistName: therapist?.name || "Therapist",
    therapistQual: therapist?.qualification || "N/A",

    patientId: patient?.id,
    patientName: patient?.name,
    patientAge: patient?.age,
    patientGender: patient?.gender,

    parentName: patient?.parentName || patient?.parent || "N/A",
    parentPhone: patient?.parentPhone || patient?.phone || "N/A",

    doctorName: patient?.doctorName || "Dr. Default",

    // ✅ SAFE DATA
    riskScore: latestVisit?.result?.riskScore || "N/A",
    severity: latestVisit?.result?.severity || "N/A",
    ddiagnosis: latestVisit?.result?.severity || "N/A",

    therapy: therapy?.name,
  });
};

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:999, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:16, width:'100%', maxWidth:520, boxShadow:'0 20px 60px rgba(0,0,0,0.2)', overflow:'hidden', maxHeight:'90vh', overflowY:'auto' }}>
        {/* Header */}
        <div style={{ padding:'18px 24px', borderBottom:'1px solid var(--border)', background:mode==='online'?'var(--blue-lt)':'var(--green-lt)' }}>
          <div style={{ fontWeight:700, fontSize:16, marginBottom:2 }}>{mode==='online'?'🖥 Book Online Session':'🏥 Schedule In-Person Visit'}</div>
          <div style={{ fontSize:13, color:'var(--text2)' }}>
            {mode==='online'?`Video consultation — ${therapy.name}`:`In-person at ${HOSPITAL.name} — ${therapy.name}`}
          </div>
        </div>

        <div style={{ padding:'20px 24px' }}>
          {/* Dept info for in-person */}
          {mode==='inperson' && (
            <div style={{ background:'var(--bg)', borderRadius:10, padding:'12px 14px', marginBottom:16 }}>
              <div style={{ fontWeight:600, fontSize:13, marginBottom:6 }}>🏥 {dept.name}</div>
              <div style={{ fontSize:13, color:'var(--text2)', lineHeight:1.7 }}>
                📍 {dept.floor}, {HOSPITAL.name}<br/>
                📞 {dept.ext} · {dept.hours}
              </div>
            </div>
          )}

          {/* Step 1: Date */}
          <div style={{ marginBottom:18 }}>
            <div style={{ fontWeight:600, fontSize:13, marginBottom:10 }}>
              <span style={{ background:'var(--blue2)', color:'#fff', width:20, height:20, borderRadius:'50%', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, marginRight:8 }}>1</span>
              Select Date
            </div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              {dates.map(d=>(
                <button key={d.value} onClick={()=>{ setSelectedDate(d.value); setSelectedTherapist(''); setSelectedSlot(''); }} style={{ padding:'8px 14px', borderRadius:8, border:`1.5px solid ${selectedDate===d.value?'var(--blue2)':'var(--border)'}`, background:selectedDate===d.value?'var(--blue-lt)':'#fff', color:selectedDate===d.value?'var(--blue)':'var(--text2)', fontFamily:'Inter,sans-serif', fontWeight:500, fontSize:13, cursor:'pointer' }}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Therapist */}
          {selectedDate && (
            <div style={{ marginBottom:18 }}>
              <div style={{ fontWeight:600, fontSize:13, marginBottom:10 }}>
                <span style={{ background:'var(--blue2)', color:'#fff', width:20, height:20, borderRadius:'50%', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, marginRight:8 }}>2</span>
                Select Therapist
              </div>
              {availableTherapists.length===0 ? (
                <div style={{ background:'var(--amber-lt)', border:'1px solid var(--amber-bd)', borderRadius:10, padding:'12px 14px', fontSize:13, color:'#78350f' }}>
                  ⚠ No therapists available on this day in {dept.name}. Please try a different date.
                </div>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {availableTherapists.map(t=>(
                    <button key={t.id} onClick={()=>{ setSelectedTherapist(t.id); setSelectedSlot(''); }} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 14px', borderRadius:10, border:`1.5px solid ${selectedTherapist===t.id?'var(--blue2)':'var(--border)'}`, background:selectedTherapist===t.id?'var(--blue-lt)':'#fff', textAlign:'left', cursor:'pointer', transition:'all 0.15s' }}>
                      <div style={{ width:38, height:38, borderRadius:'50%', background:selectedTherapist===t.id?'var(--blue2)':'var(--bg)', display:'flex', alignItems:'center', justifyContent:'center', color:selectedTherapist===t.id?'#fff':'var(--text2)', fontWeight:700, fontSize:15, flexShrink:0 }}>
                        {t.name?.[0]}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:600, fontSize:14, color:selectedTherapist===t.id?'var(--blue)':'var(--text)' }}>{t.name}</div>
                        <div style={{ fontSize:12, color:'var(--muted)' }}>{t.qualification} · Available: {t.availableDays?.join(', ')}</div>
                      </div>
                      {selectedTherapist===t.id && <span style={{ color:'var(--blue)', fontSize:18 }}>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Time slot (online only) */}
          {mode==='online' && selectedTherapist && (
            <div style={{ marginBottom:18 }}>
              <div style={{ fontWeight:600, fontSize:13, marginBottom:10 }}>
                <span style={{ background:'var(--blue2)', color:'#fff', width:20, height:20, borderRadius:'50%', display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, marginRight:8 }}>3</span>
                Select Time
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                {HOSPITAL.timeSlots.map(slot=>(
                  <button key={slot} onClick={()=>setSelectedSlot(slot)} style={{ padding:'10px', borderRadius:8, border:`1.5px solid ${selectedSlot===slot?'var(--blue2)':'var(--border)'}`, background:selectedSlot===slot?'var(--blue-lt)':'#fff', color:selectedSlot===slot?'var(--blue)':'var(--text2)', fontFamily:'Inter,sans-serif', fontWeight:500, fontSize:13, cursor:'pointer' }}>
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Confirmation preview */}
          {canConfirm && (
            <div style={{ background:'var(--green-lt)', border:'1px solid var(--green-bd)', borderRadius:10, padding:'12px 14px', marginBottom:16, fontSize:13, color:'#14532d', lineHeight:1.7 }}>
              ✅ <strong>Ready to confirm:</strong><br/>
              {therapist?.name} · {new Date(selectedDate).toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'long'})}
              {selectedSlot&&` at ${selectedSlot}`}<br/>
              <span style={{ fontSize:12, color:'var(--green)' }}>This booking will be saved and visible in {patient.name}'s report.</span>
            </div>
          )}

          <div style={{ display:'flex', gap:10 }}>
            <Btn onClick={confirm} disabled={!canConfirm}>Confirm Booking</Btn>
            <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Referral card — CLEAN: only specific flags, no generic clinical info ────────
function ReferralCard({ t, index, total, responses, referralStatus, patient, onStatusChange }) {
  const [open,    setOpen]    = useState(index===0);
  const [booking, setBooking] = useState(null);

  const icons = {'ABA':'🧩','Speech':'💬','Sensory':'🌀','Occupational':'✋','Social':'👥','Developmental':'📋'};
  const icon  = Object.entries(icons).find(([k])=>t.name.includes(k))?.[1]||'💊';
  const priC  = t.priority==='High'?'var(--red)':t.priority==='Medium'?'var(--amber)':'var(--green)';
  const priBg = t.priority==='High'?'var(--red-lt)':t.priority==='Medium'?'var(--amber-lt)':'var(--green-lt)';
  const priBd = t.priority==='High'?'var(--red-bd)':t.priority==='Medium'?'var(--amber-bd)':'var(--green-bd)';

  const status = referralStatus?.[t.name];
  const dept   = HOSPITAL.departments[t.department]||HOSPITAL.departments.behavioral;

  // Get specific flags that triggered this therapy
  const triggeredFlags = QUESTIONS.filter(q => {
    const ans = responses?.[q.id];
    const isRisk = ans === RISK_MAP[q.id];
    // Map therapy to relevant questions
    const relevantQ = {
      'ABA':         ['A1','A2','A3','A4','A5','A6','A7'],
      'Speech':      ['A2','A5','A9'],
      'Sensory':     ['A10'],
      'Occupational':['A4','A5'],
      'Social':      ['A3','A6'],
      'Developmental':['A1','A2','A3'],
    };
    const key = Object.keys(relevantQ).find(k=>t.name.includes(k));
    return key && relevantQ[key].includes(q.id) && isRisk && ans;
  });

  const handleBookingConfirm = (details) => {
    setBooking(null);
    onStatusChange(t.name, 'booked', details);
  };

  return (
    <>
      <div style={{ display:'flex', gap:0, position:'relative' }}>
        {/* Step indicator */}
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flexShrink:0, marginRight:14 }}>
          <div style={{ width:34, height:34, borderRadius:'50%', background:open?priC:'#fff', border:`2px solid ${priC}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:open?15:12, color:open?'#fff':priC, fontWeight:700, zIndex:1, transition:'all 0.2s' }}>
            {status?.status==='booked'?'✓':open?icon:index+1}
          </div>
          {index<total-1&&<div style={{ width:2, flex:1, minHeight:12, background:'var(--border)', marginTop:3 }}/>}
        </div>

        {/* Card */}
        <div style={{ flex:1, marginBottom:12 }}>
          <div style={{ border:`1px solid ${open?priBd:'var(--border)'}`, borderRadius:12, overflow:'hidden', background:'#fff', boxShadow:open?'0 2px 8px rgba(0,0,0,0.06)':'none', transition:'all 0.2s' }}>
            {/* Header */}
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'13px 16px', cursor:'pointer', background:open?priBg:'#fff' }} onClick={()=>setOpen(o=>!o)}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <span style={{ fontSize:18 }}>{icon}</span>
                <div>
                  <div style={{ fontWeight:700, fontSize:14 }}>{t.name}</div>
                  <div style={{ fontSize:12, color:'var(--muted)', marginTop:1 }}>{dept.name} · {dept.floor}</div>
                </div>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                {status?.status==='booked' && <span style={{ background:'var(--green-lt)', color:'var(--green)', border:'1px solid var(--green-bd)', padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:700 }}>✓ Booked</span>}
                {status?.status==='skipped' && <span style={{ background:'#f1f5f9', color:'var(--muted)', border:'1px solid var(--border)', padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:700 }}>Skipped</span>}
                {!status && <span style={{ background:'var(--amber-lt)', color:'var(--amber)', border:'1px solid var(--amber-bd)', padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:700 }}>⏳ Pending</span>}
                <span style={{ background:priBg, color:priC, border:`1px solid ${priBd}`, padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:700 }}>{t.priority==='Routine'?'Routine':t.priority}</span>
                <span style={{ color:'var(--muted)', fontSize:11, display:'inline-block', transform:open?'rotate(180deg)':'none', transition:'transform 0.2s' }}>▼</span>
              </div>
            </div>

            {/* Body */}
            {open && (
              <div style={{ borderTop:`1px solid ${priBd}` }}>

                {/* Specific flags for THIS child */}
                {triggeredFlags.length>0 && (
                  <div style={{ padding:'12px 16px', background:priBg, borderBottom:`1px solid ${priBd}` }}>
                    <div style={{ fontSize:11, fontWeight:700, color:priC, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>
                      Triggered by {triggeredFlags.length} flag{triggeredFlags.length!==1?'s':''} in {patient.name}'s screening
                    </div>
                    <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                      {triggeredFlags.map(q=>{
                        const ans = responses?.[q.id];
                        const isRisk = ans===RISK_MAP[q.id];
                        return (
                          <div key={q.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', background:'rgba(255,255,255,0.7)', borderRadius:7, padding:'7px 10px' }}>
                            <span style={{ fontSize:13, color:'var(--text)' }}>
                              <strong style={{ color:priC, marginRight:6 }}>{q.id}</strong>{q.text}
                            </span>
                            <span style={{ fontSize:12, fontWeight:700, color:isRisk?'var(--red)':'var(--green)', textTransform:'capitalize', flexShrink:0, marginLeft:8 }}>
                              {isRisk?'✗':'✓'} {ans}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Refer to */}
                <div style={{ padding:'10px 16px', borderBottom:`1px solid ${priBd}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:13, color:'var(--text2)' }}>Refer to</span>
                  <span style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{t.referTo}</span>
                </div>

                {/* Booking confirmation */}
                {status?.status==='booked' && (
                  <div style={{ padding:'14px 16px', background:'var(--green-lt)', borderBottom:'1px solid var(--green-bd)' }}>
                    <div style={{ fontSize:11, fontWeight:700, color:'var(--green)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>✅ Appointment Booked</div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                      {[
                        ['Therapist', `${status.bookingDetails?.therapistName} (${status.bookingDetails?.therapistQual})`],
                        ['Mode',      status.bookingDetails?.mode==='online'?'🖥 Online':'🏥 In-Person'],
                        ['Date',      new Date(status.bookingDetails?.date).toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'long',year:'numeric'})],
                        status.bookingDetails?.slot?['Time',status.bookingDetails.slot]:null,
                      ].filter(Boolean).map(([l,v])=>(
                        <div key={l} style={{ background:'rgba(255,255,255,0.8)', borderRadius:7, padding:'7px 10px' }}>
                          <div style={{ fontSize:11, color:'var(--muted)', marginBottom:2 }}>{l}</div>
                          <div style={{ fontSize:13, fontWeight:600, color:'var(--green)' }}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Booking buttons */}
                {status?.status!=='booked' && (
                  <div style={{ padding:'14px 16px' }}>
                    <div style={{ fontWeight:600, fontSize:13, marginBottom:10 }}>Book this referral</div>
                    <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:8 }}>
                      <button onClick={()=>setBooking('online')} style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 18px', borderRadius:10, border:'1.5px solid var(--blue-bd)', background:'var(--blue-lt)', color:'var(--blue)', fontFamily:'Inter,sans-serif', fontWeight:600, fontSize:14, cursor:'pointer' }}>
                        🖥 Online Session
                      </button>
                      <button onClick={()=>setBooking('inperson')} style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 18px', borderRadius:10, border:'1.5px solid var(--green-bd)', background:'var(--green-lt)', color:'var(--green)', fontFamily:'Inter,sans-serif', fontWeight:600, fontSize:14, cursor:'pointer' }}>
                        🏥 In-Person Visit
                      </button>
                      <button onClick={()=>onStatusChange(t.name,'skipped',{})} style={{ padding:'10px 18px', borderRadius:10, border:'1px solid var(--border)', background:'#fff', color:'var(--muted)', fontFamily:'Inter,sans-serif', fontWeight:500, fontSize:13, cursor:'pointer' }}>
                        Skip
                      </button>
                    </div>
                    <div style={{ fontSize:12, color:'var(--muted)' }}>
                      🖥 Online — video call, suitable for follow-ups &nbsp;·&nbsp;
                      🏥 In-Person — first sessions at {HOSPITAL.name}
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      </div>

      {booking && <BookingPanel therapy={t} mode={booking} patient={patient} onConfirm={handleBookingConfirm} onClose={()=>setBooking(null)}/>}
    </>
  );
}

// ── Share modal ────────────────────────────────────────────────────────────────
function ShareModal({ patient, visitIndex, onClose, onShared }) {
  const [shared, setShared] = useState(false);
  const [copied, setCopied] = useState(false);
  const base   = `${window.location.origin}${window.location.pathname}`;
  const rLink  = `${base}#/report/${patient.id}/${visitIndex}`;
  const msg    = `Hello, the screening report for ${patient.name} is ready. Please view it here: ${rLink}`;

  const doShare = () => { shareReport(patient.id, visitIndex).then(()=>{ setShared(true); onShared(); }).catch(()=>{}); };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:999, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ background:'#fff', borderRadius:16, padding:32, width:'100%', maxWidth:480, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        {!shared ? (
          <>
            <div style={{ fontWeight:700, fontSize:18, marginBottom:8 }}>Share Report with Parent</div>
            <div style={{ color:'var(--text2)', fontSize:14, lineHeight:1.65, marginBottom:16 }}>
              The parent will see a <strong>plain-language version</strong> — no risk percentages, no clinical terms. They will see:
            </div>
            {['Outcome in simple, reassuring language','Booked appointment details','Home tips for each therapy','Next follow-up visit date','Hospital contact information'].map((item,i)=>(
              <div key={i} style={{ display:'flex', gap:8, marginBottom:7 }}>
                <span style={{ color:'var(--green)', fontWeight:700 }}>✓</span>
                <span style={{ fontSize:13, color:'var(--text2)' }}>{item}</span>
              </div>
            ))}
            <div style={{ background:'var(--amber-lt)', border:'1px solid var(--amber-bd)', borderRadius:9, padding:'11px 13px', margin:'16px 0', fontSize:13, color:'#78350f' }}>
              ⚠ Please explain the findings to the parent in person before sharing this report. Do not let them read it alone for the first time.
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <Btn onClick={doShare}>📤 Share Report Now</Btn>
              <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
            </div>
          </>
        ) : (
          <>
            <div style={{ textAlign:'center', padding:'8px 0 16px' }}>
              <div style={{ fontSize:44, marginBottom:12 }}>✅</div>
              <div style={{ fontWeight:700, fontSize:18, marginBottom:6 }}>Report Shared</div>
              <div style={{ color:'var(--text2)', fontSize:14, marginBottom:20, lineHeight:1.6 }}>
                Send this link to {patient.parentName||'the parent'} via WhatsApp or show it to them directly.
              </div>
            </div>
            <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:9, padding:'11px 13px', fontSize:12, color:'var(--blue)', wordBreak:'break-all', marginBottom:12 }}>{rLink}</div>
            <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
              <Btn variant="ghost" size="sm" onClick={()=>{ navigator.clipboard.writeText(rLink); setCopied(true); setTimeout(()=>setCopied(false),2000); }}>{copied?'✓ Copied!':'📋 Copy Link'}</Btn>
              <Btn variant="ghost" size="sm" onClick={()=>window.open(`https://wa.me/${patient.parentPhone?.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`)}>📲 WhatsApp</Btn>

            </div>
            <Btn full onClick={onClose}>Done</Btn>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main Analysis page ─────────────────────────────────────────────────────────
export default function Analysis({ nav, patient:ip }) {
  const [patient,    setPatient]    = useState(ip);
  const [eyeFile,    setEyeFile]    = useState(null);
  const [mriFile,    setMriFile]    = useState(null);
  const [notes,      setNotes]      = useState('');
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [tab,        setTab]        = useState('result');
  const [showShare,  setShowShare]  = useState(false);
  const [docNotes,   setDocNotes]   = useState('');
  const [savedNotes, setSavedNotes] = useState(false);

  const lv      = patient.visits?.[patient.visits.length-1];
  const vi      = (patient.visits?.length||1)-1;
  const result  = lv?.result;
  const hasRes  = !!result?.riskScore;
  const resp    = lv?.responses||{};
  const maxShap = Math.max(...(result?.shapValues||[]).map(s=>s.value),1);
  const refStat = lv?.referralStatus||{};
  const booked  = result?.therapies?.filter(t=>refStat[t.name]?.status==='booked').length||0;

  const reload = () => { getPatient(patient.id).then(f=>{ if(f) setPatient(f); }).catch(()=>{}); };

  const runAnalysis = () => {
    setLoading(true); setError('');
    analyzePatient(patient.id,{eyeFile,mriFile,clinicalNotes:notes})
      .then(u=>{ setPatient(u); setTab('result'); })
      .catch(e=>{ setError(e.message||'Analysis failed.'); })
      .finally(()=>setLoading(false));
  };

  const handleReferralChange = (therapyName,status,details) => {
    updateReferralStatus(patient.id,vi,therapyName,status,details).then(u=>{ if(u) setPatient(u); }).catch(()=>{});
  };

  const saveNotes = () => {
    updateDoctorNotes(patient.id,vi,docNotes).then(u=>{ if(u){ setPatient(u); setSavedNotes(true); setTimeout(()=>setSavedNotes(false),2000); } }).catch(()=>{});
  };

  const progressData = patient.visits?.filter(v=>v.result?.riskScore).map((v,i)=>({ name:`Visit ${i+1}`, risk:v.result.riskScore, date:new Date(v.date).toLocaleDateString('en-GB',{day:'2-digit',month:'short'}) }));
  const visitResponses = patient.visits?.filter(v=>v.formSubmitted&&Object.keys(v.responses||{}).length>0);

  return (
    <Layout nav={nav} active="doctor">
      <div className="anim">
        <PageHeader title={`Analysis — ${patient.name}`} subtitle={`${patient.age} yrs · ${patient.gender} · Visit ${vi+1}`}
          back="Back to Patient" onBack={()=>nav('patient',{patient})}
          actions={hasRes?(lv?.reportShared?<Badge color="green">✓ Report Shared</Badge>:<Btn variant="success" onClick={()=>setShowShare(true)}>📤 Share Report with Parent</Btn>):null}
        />

        {/* Upload section */}
        {!hasRes && (
          <Card style={{ marginBottom:16 }}>
            <div style={{ fontWeight:600, fontSize:14, marginBottom:4 }}>Upload Clinical Data & Run Analysis</div>
            <div style={{ color:'var(--text2)', fontSize:13, marginBottom:20, lineHeight:1.6 }}>
              {lv?.formSubmitted?'✅ Parent questionnaire received. Upload clinical files and run the analysis.':'⚠ Parent questionnaire not yet submitted. You can still run the analysis with available data.'}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
              {[{k:'eye',icon:'🎥',label:'Eye Tracking Video',sub:'MP4, AVI, MOV',accept:'video/*',f:eyeFile,set:setEyeFile},{k:'mri',icon:'🧬',label:'Brain Scan (MRI)',sub:'JPEG, DICOM, NIfTI',accept:'image/*,.dcm,.nii',f:mriFile,set:setMriFile}].map(item=>(
                <label key={item.k} style={{ border:`2px dashed ${item.f?'var(--green)':'var(--border)'}`, borderRadius:10, padding:20, textAlign:'center', cursor:'pointer', background:item.f?'var(--green-lt)':'var(--bg)', display:'block', transition:'all 0.15s' }}>
                  <input type="file" accept={item.accept} style={{ display:'none' }} onChange={e=>e.target.files[0]&&item.set(e.target.files[0])}/>
                  <div style={{ fontSize:26, marginBottom:6 }}>{item.icon}</div>
                  <div style={{ fontWeight:600, fontSize:13, marginBottom:2 }}>{item.label}</div>
                  {item.f?<div style={{ color:'var(--green)', fontSize:12, marginTop:4 }}>✅ {item.f.name}</div>:<div style={{ color:'var(--muted)', fontSize:12 }}>Click to upload · {item.sub}</div>}
                </label>
              ))}
            </div>
            <div style={{ marginBottom:16 }}>
              <label style={{ display:'block', fontWeight:500, fontSize:13, marginBottom:6 }}>Clinical Observation Notes</label>
              <textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} placeholder="e.g. Child showed limited eye contact. Responded to name twice out of five attempts. Parent reports some improvement at home over the past month." style={{ width:'100%', padding:'10px 12px', border:'1px solid var(--border)', borderRadius:8, fontSize:13, fontFamily:'Inter,sans-serif', resize:'vertical', outline:'none', lineHeight:1.6 }}/>
            </div>
            {error&&<div style={{ background:'var(--red-lt)', border:'1px solid var(--red-bd)', borderRadius:8, padding:'10px 14px', color:'var(--red)', fontSize:13, marginBottom:14 }}>⚠ {error}</div>}
            <Btn onClick={runAnalysis} disabled={loading}>{loading?<><Spinner size={14} color="#fff"/>Running Analysis…</>:'🔬 Run Screening Analysis →'}</Btn>
          </Card>
        )}

        {/* Tabs */}
        {hasRes && (
          <>
            <div style={{ display:'flex', gap:4, marginBottom:16, background:'var(--white)', border:'1px solid var(--border)', borderRadius:10, padding:4, width:'fit-content', flexWrap:'wrap' }}>
              {[['result','📊 Result'],['referrals',`📋 Referrals${booked>0?` (${booked}/${result?.therapies?.length})`:''}`,],['responses','📝 A1–A10'],['progress','📈 Progress']].map(([t,l])=>(
                <button key={t} onClick={()=>setTab(t)} style={{ padding:'8px 16px', borderRadius:7, border:'none', cursor:'pointer', background:tab===t?'var(--blue2)':'transparent', color:tab===t?'#fff':'var(--text2)', fontFamily:'Inter,sans-serif', fontWeight:500, fontSize:13, transition:'all 0.15s' }}>{l}</button>
              ))}
            </div>

            {/* ── RESULT ── */}
            {tab==='result' && (
              <div className="anim">
                {result.alertRequired && (
                  <div style={{ background:'var(--red-lt)', border:'1px solid var(--red-bd)', borderRadius:10, padding:'14px 18px', marginBottom:16 }}>
                    <div style={{ fontWeight:700, fontSize:14, color:'var(--red)', marginBottom:6 }}>🚨 High Risk — Immediate Action Required</div>
                    <div style={{ fontSize:13, color:'#7f1d1d', lineHeight:1.7 }}>
                      <strong>Patient:</strong> {patient.name} &nbsp;·&nbsp; <strong>Risk:</strong> {result.riskScore}% ({result.severity}) &nbsp;·&nbsp; <strong>Date:</strong> {new Date(lv.date).toLocaleString()}<br/>
                      <strong>Action:</strong> Initiate immediate referrals. Explain findings to parent. Schedule follow-up within 2 weeks.
                    </div>
                  </div>
                )}

                <Card style={{ marginBottom:16, border:`1.5px solid ${scC(result.severity)}30`, background:result.severity==='High'?'var(--red-lt)':result.severity==='Moderate'?'var(--amber-lt)':'var(--green-lt)' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
                    <div>
                      <div style={{ fontSize:12, fontWeight:600, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8 }}>Screening Result</div>
                      <div style={{ fontSize:26, fontWeight:700, color:scC(result.severity), fontFamily:'Bricolage Grotesque,sans-serif', marginBottom:8 }}>{result.riskScore}% Risk Score — {result.severity} Severity</div>
                      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                        <Badge color={sc(result.severity)}>{result.severity} Risk</Badge>
                        {lv?.eyeTracking?.uploaded&&<Badge color="blue">Eye Tracking ✓</Badge>}
                        {lv?.mriScan?.uploaded&&<Badge color="blue">MRI ✓</Badge>}
                        <Badge color="gray">Behavioral ✓</Badge>
                        {patient.geneticMarkers==='yes'&&<Badge color="amber">Genetic Risk ✓</Badge>}
                      </div>
                    </div>
                    <svg width={100} height={100}>
                      <circle cx={50} cy={50} r={40} fill="none" stroke="var(--border)" strokeWidth={9}/>
                      <circle cx={50} cy={50} r={40} fill="none" stroke={scC(result.severity)} strokeWidth={9} strokeDasharray={2*Math.PI*40} strokeDashoffset={2*Math.PI*40*(1-result.riskScore/100)} strokeLinecap="round" style={{ transform:'rotate(-90deg)', transformOrigin:'50px 50px' }}/>
                      <text x={50} y={46} textAnchor="middle" fontFamily="Bricolage Grotesque,sans-serif" fontWeight="700" fontSize="15" fill={scC(result.severity)}>{result.riskScore}%</text>
                      <text x={50} y={60} textAnchor="middle" fontFamily="Inter,sans-serif" fontSize="10" fill="var(--muted)">risk</text>
                    </svg>
                  </div>
                </Card>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
                  <Card>
                    <div style={{ fontWeight:600, fontSize:13, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:6 }}>What influenced this result</div>
                    <div style={{ fontSize:12, color:'var(--muted)', marginBottom:14 }}>Longer bar = stronger contribution to risk score</div>
                    {result.shapValues?.map(sv=>(
                      <div key={sv.feature} style={{ marginBottom:12 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:5 }}>
                          <span style={{ color:'var(--text2)' }}>{sv.feature}</span>
                          <span style={{ fontWeight:700, color:'var(--blue)' }}>{sv.value}</span>
                        </div>
                        <div style={{ height:6, borderRadius:3, background:'var(--bg)', overflow:'hidden' }}>
                          <div style={{ height:'100%', borderRadius:3, background:'var(--blue2)', width:`${(sv.value/maxShap)*100}%`, transition:'width 0.6s ease' }}/>
                        </div>
                      </div>
                    ))}
                  </Card>

                  <Card>
                    <div style={{ fontWeight:600, fontSize:13, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:14 }}>Clinical Measurements</div>
                    <div style={{ marginBottom:14 }}>
                      <div style={{ fontSize:13, fontWeight:600, marginBottom:8 }}>👁 Eye Tracking</div>
                      {lv?.eyeTracking?.uploaded?(
                        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
                          {[['EAR',lv.eyeTracking.EAR?.toFixed(3),'Eye openness'],['MAR',lv.eyeTracking.MAR?.toFixed(3),'Mouth ratio'],['Blinks/min',lv.eyeTracking.blinkFrequency?.toFixed(1),'Blink rate']].map(([l,v,sub])=>(
                            <div key={l} style={{ background:'var(--bg)', borderRadius:8, padding:'8px', textAlign:'center' }}>
                              <div style={{ fontSize:10, color:'var(--muted)', marginBottom:2 }}>{l}</div>
                              <div style={{ fontWeight:700, fontSize:14 }}>{v||'—'}</div>
                              <div style={{ fontSize:10, color:'var(--muted)' }}>{sub}</div>
                            </div>
                          ))}
                        </div>
                      ):<div style={{ fontSize:13, color:'var(--muted)', background:'var(--bg)', padding:'10px', borderRadius:8 }}>Not uploaded this visit</div>}
                    </div>
                    <Divider my={10}/>
                    <div style={{ marginBottom:14 }}>
                      <div style={{ fontSize:13, fontWeight:600, marginBottom:8 }}>🧬 Brain Scan (MRI)</div>
                      {lv?.mriScan?.uploaded?(
                        <div>
                          <div style={{ fontSize:13, color:'var(--green)', fontWeight:600, marginBottom:8 }}>✅ {lv.mriScan.fileName}</div>
                          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                            {[['Type','Structural MRI'],['Analysis','Brain region patterns'],['Volume Index',lv.mriScan.brainVolumeIndex?.toFixed(3)||'—'],['Status','Analysed']].map(([l,v])=>(
                              <div key={l} style={{ background:'var(--bg)', borderRadius:8, padding:'7px 10px' }}>
                                <div style={{ fontSize:10, color:'var(--muted)', marginBottom:2 }}>{l}</div>
                                <div style={{ fontSize:12, fontWeight:600 }}>{v}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ):<div style={{ fontSize:13, color:'var(--muted)', background:'var(--bg)', padding:'10px', borderRadius:8 }}>Not uploaded this visit</div>}
                    </div>
                    {lv?.clinicalNotes&&<><Divider my={10}/><div style={{ fontSize:13, fontWeight:600, marginBottom:6 }}>📝 Clinical Notes</div><div style={{ fontSize:13, color:'var(--text2)', fontStyle:'italic', background:'var(--bg)', padding:'9px 11px', borderRadius:8, lineHeight:1.6 }}>"{lv.clinicalNotes}"</div></>}
                  </Card>
                </div>

                <Card>
                  <div style={{ fontWeight:600, fontSize:14, marginBottom:8 }}>📋 Doctor's Notes for This Visit</div>
                  <textarea value={docNotes||lv?.doctorNotes||''} onChange={e=>setDocNotes(e.target.value)} rows={3} placeholder="Record your clinical observations, decisions made, and plan for next visit…" style={{ width:'100%', padding:'10px 12px', border:'1px solid var(--border)', borderRadius:8, fontSize:13, fontFamily:'Inter,sans-serif', resize:'vertical', outline:'none', lineHeight:1.6, marginBottom:10 }}/>
                  <Btn size="sm" onClick={saveNotes} disabled={savedNotes}>{savedNotes?'✓ Saved':'Save Notes'}</Btn>
                </Card>
              </div>
            )}

            {/* ── REFERRALS ── */}
            {tab==='referrals' && (
              <div className="anim">
                <Card>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16, flexWrap:'wrap', gap:12 }}>
                    <div>
                      <div style={{ fontWeight:700, fontSize:17, marginBottom:4 }}>Therapy Referral Plan</div>
                      <div style={{ fontSize:13, color:'var(--text2)' }}>
                        {result.therapies?.length} recommendation{result.therapies?.length!==1?'s':''} for {patient.name} — {booked} booked
                      </div>
                    </div>
                    {!lv?.reportShared?<Btn variant="success" size="sm" onClick={()=>setShowShare(true)}>📤 Share with Parent</Btn>:<Badge color="green">✓ Report Shared</Badge>}
                  </div>

                  {/* Summary */}
                  <div style={{ display:'flex', gap:16, marginBottom:16, padding:'12px 14px', background:'var(--bg)', borderRadius:10, flexWrap:'wrap' }}>
                    {[['Booked',result.therapies?.filter(t=>refStat[t.name]?.status==='booked').length||0,'var(--green)'],['Pending',result.therapies?.filter(t=>!refStat[t.name]||refStat[t.name]?.status==='pending').length||0,'var(--amber)'],['Skipped',result.therapies?.filter(t=>refStat[t.name]?.status==='skipped').length||0,'var(--muted)']].map(([l,v,c])=>(
                      <div key={l}><span style={{ fontWeight:700, color:c, fontSize:16 }}>{v}</span> <span style={{ fontSize:13, color:'var(--text2)' }}>{l}</span></div>
                    ))}
                  </div>

                  <Divider my={0}/>
                  <div style={{ marginTop:20 }}>
                    {result.therapies?.map((t,i)=>(
                      <ReferralCard key={i} t={t} index={i} total={result.therapies.length} responses={resp} referralStatus={refStat} patient={patient} onStatusChange={handleReferralChange}/>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {/* ── A1–A10 ── */}
            {tab==='responses' && (
              <Card className="anim">
                <div style={{ fontWeight:600, fontSize:15, marginBottom:4 }}>Behavioral Screening — A1 to A10</div>
                <div style={{ color:'var(--text2)', fontSize:13, marginBottom:20 }}>Submitted by {patient.parentName||'parent'} · {result.flagged}/10 risk indicators flagged</div>
                {QUESTIONS.map((q,i)=>{
                  const ans=resp[q.id]; const isRisk=ans===RISK_MAP[q.id];
                  const c=ans==='yes'?'var(--green)':ans==='no'?'var(--red)':'var(--amber)';
                  return(
                    <div key={q.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'11px 0', borderBottom:i<9?'1px solid var(--border)':'none', gap:12 }}>
                      <div style={{ flex:1 }}>
                        <span style={{ fontWeight:700, color:'var(--blue)', marginRight:8, fontSize:13 }}>{q.id}</span>
                        <span style={{ fontSize:14 }}>{q.text}</span>
                        {isRisk&&ans&&<span style={{ marginLeft:8, fontSize:11, background:'var(--red-lt)', color:'var(--red)', border:'1px solid var(--red-bd)', padding:'2px 7px', borderRadius:100, fontWeight:600 }}>Risk indicator</span>}
                      </div>
                      {ans?<span style={{ background:ans==='yes'?'var(--green-lt)':ans==='no'?'var(--red-lt)':'var(--amber-lt)', color:c, border:`1px solid ${c}30`, padding:'4px 12px', borderRadius:100, fontWeight:700, fontSize:13, textTransform:'capitalize', flexShrink:0 }}>{ans}</span>:<span style={{ color:'var(--muted)', fontSize:13 }}>—</span>}
                    </div>
                  );
                })}
              </Card>
            )}

            {/* ── PROGRESS ── */}
            {tab==='progress' && (
              <div className="anim">
                <Card style={{ marginBottom:16 }}>
                  {progressData?.length>1 && (()=>{
                    const first=progressData[0].risk; const last=progressData[progressData.length-1].risk;
                    const diff=+(last-first).toFixed(1); const imp=diff<0;
                    return(
                      <div style={{ display:'flex', gap:16, marginBottom:20, flexWrap:'wrap' }}>
                        <div style={{ background:imp?'var(--green-lt)':'var(--red-lt)', border:`1px solid ${imp?'var(--green-bd)':'var(--red-bd)'}`, borderRadius:10, padding:'12px 18px', flex:1, minWidth:160 }}>
                          <div style={{ fontSize:12, fontWeight:600, color:imp?'var(--green)':'var(--red)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>Overall Trend</div>
                          <div style={{ fontSize:20, fontWeight:700, color:imp?'var(--green)':'var(--red)' }}>{imp?'↓ Improving':'↑ Worsening'}</div>
                          <div style={{ fontSize:13, color:'var(--text2)', marginTop:2 }}>{Math.abs(diff)}% {imp?'decrease':'increase'} from visit 1</div>
                        </div>
                        <div style={{ background:'var(--bg)', borderRadius:10, padding:'12px 18px', flex:1, minWidth:160 }}>
                          <div style={{ fontSize:12, fontWeight:600, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:4 }}>Risk Change</div>
                          <div style={{ fontSize:20, fontWeight:700 }}>{first}% → {last}%</div>
                          <div style={{ fontSize:13, color:'var(--text2)', marginTop:2 }}>Over {progressData.length} visits</div>
                        </div>
                      </div>
                    );
                  })()}

                  <div style={{ fontWeight:600, fontSize:15, marginBottom:8 }}>Risk Score Across Visits</div>
                  <div style={{ color:'var(--text2)', fontSize:13, marginBottom:16 }}>Downward trend = child is responding well to therapy</div>
                  {progressData?.length>1?(
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={progressData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                        <XAxis dataKey="name" tick={{ fontSize:12, fontFamily:'Inter' }} stroke="var(--muted)"/>
                        <YAxis domain={[0,100]} tickFormatter={v=>`${v}%`} tick={{ fontSize:12 }} stroke="var(--muted)"/>
                        <Tooltip formatter={v=>[`${v}%`,'Risk Score']} contentStyle={{ fontFamily:'Inter', borderRadius:8, border:'1px solid var(--border)', fontSize:13 }} labelFormatter={(_,p)=>p?.[0]?.payload?.date||''}/>
                        <Line type="monotone" dataKey="risk" stroke="var(--blue2)" strokeWidth={2.5} dot={{ fill:'var(--blue2)', r:5 }}/>
                      </LineChart>
                    </ResponsiveContainer>
                  ):(
                    <div style={{ textAlign:'center', padding:'32px', color:'var(--muted)', background:'var(--bg)', borderRadius:10 }}>Schedule a follow-up visit to track progress over time.</div>
                  )}
                </Card>

                {/* Behavioral changes */}
                {visitResponses?.length>1&&(
                  <Card style={{ marginBottom:16 }}>
                    <div style={{ fontWeight:600, fontSize:15, marginBottom:4 }}>Behavioral Changes Across Visits</div>
                    <div style={{ fontSize:13, color:'var(--text2)', marginBottom:16 }}>How each A1–A10 answer changed over time — green = improvement</div>
                    <div style={{ overflowX:'auto' }}>
                      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
                        <thead>
                          <tr style={{ background:'var(--bg)', borderBottom:'1px solid var(--border)' }}>
                            <th style={{ padding:'8px 12px', textAlign:'left', fontWeight:600, color:'var(--text2)', minWidth:160 }}>Question</th>
                            {visitResponses.map((_,i)=><th key={i} style={{ padding:'8px 12px', textAlign:'center', fontWeight:600, color:'var(--blue)' }}>Visit {i+1}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {QUESTIONS.map(q=>{
                            const answers=visitResponses.map(v=>v.responses?.[q.id]||'—');
                            const improved=answers.length>=2&&answers[0]!=='—'&&answers[answers.length-1]!=='—'&&answers[0]!==answers[answers.length-1];
                            return(
                              <tr key={q.id} style={{ borderBottom:'1px solid var(--border)', background:improved?'var(--green-lt)':'transparent' }}>
                                <td style={{ padding:'10px 12px', fontWeight:500 }}>
                                  {improved&&<span style={{ fontSize:11, color:'var(--green)', marginRight:4 }}>✓</span>}
                                  <span style={{ color:'var(--blue)', fontWeight:700, marginRight:4 }}>{q.id}</span>{q.text}
                                </td>
                                {answers.map((a,i)=>{
                                  const c=a==='yes'?'var(--green)':a==='no'?'var(--red)':a==='sometimes'?'var(--amber)':'var(--muted)';
                                  return <td key={i} style={{ padding:'10px 12px', textAlign:'center', fontWeight:600, color:c, textTransform:'capitalize' }}>{a}</td>;
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}

                {/* Visit summary */}
                <Card>
                  <div style={{ fontWeight:600, fontSize:15, marginBottom:16 }}>Visit Summary</div>
                  {patient.visits?.filter(v=>v.result?.riskScore).map((v,i)=>(
                    <div key={i} style={{ padding:'14px 0', borderBottom:i<patient.visits.filter(x=>x.result?.riskScore).length-1?'1px solid var(--border)':'none' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8, flexWrap:'wrap', gap:8 }}>
                        <div>
                          <span style={{ fontWeight:700, fontSize:14 }}>Visit {i+1}</span>
                          <span style={{ fontSize:12, color:'var(--muted)', marginLeft:8 }}>{new Date(v.date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}</span>
                          <span style={{ fontSize:12, color:'var(--muted)', marginLeft:4 }}>· {v.doctorName}</span>
                        </div>
                        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                          <span style={{ fontWeight:700, fontSize:15, color:scC(v.result.severity) }}>{v.result.riskScore}%</span>
                          <Badge color={sc(v.result.severity)}>{v.result.severity}</Badge>
                        </div>
                      </div>
                      {v.doctorNotes&&<div style={{ background:'var(--blue-lt)', border:'1px solid var(--blue-bd)', borderRadius:8, padding:'9px 12px', marginBottom:8 }}><div style={{ fontSize:11, fontWeight:700, color:'var(--blue)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>👨‍⚕️ Doctor</div><div style={{ fontSize:13, color:'#1e40af', fontStyle:'italic' }}>"{v.doctorNotes}"</div></div>}
                      {Object.entries(v.referralStatus||{}).filter(([,r])=>r.sessionNotes).map(([therapy,ref])=>(
                        <div key={therapy} style={{ background:'var(--green-lt)', border:'1px solid var(--green-bd)', borderRadius:8, padding:'9px 12px', marginBottom:6 }}>
                          <div style={{ fontSize:11, fontWeight:700, color:'var(--green)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:3 }}>🧑‍⚕️ {ref.bookingDetails?.therapistName} — {therapy}{ref.sessionDone&&<span style={{ marginLeft:8, background:'var(--green)', color:'#fff', padding:'1px 6px', borderRadius:100, fontSize:10 }}>Done</span>}</div>
                          <div style={{ fontSize:13, color:'#14532d', fontStyle:'italic' }}>"{ref.sessionNotes}"</div>
                        </div>
                      ))}
                    </div>
                  ))}
                  {patient.visits?.filter(v=>v.result?.riskScore).length===0&&<div style={{ textAlign:'center', padding:'30px', color:'var(--muted)' }}>No completed visits yet</div>}
                </Card>

                {/* Recommended follow-up */}
                {hasRes&&(
                  <Card style={{ marginTop:16, background:'var(--blue-lt)', border:'1px solid var(--blue-bd)' }}>
                    <div style={{ fontWeight:600, fontSize:14, color:'var(--blue)', marginBottom:6 }}>📅 Recommended Follow-up</div>
                    <div style={{ fontSize:13, color:'#1e40af', lineHeight:1.8 }}>
                      <strong>Timing:</strong> {result.severity==='High'?'Within 2 weeks':result.severity==='Moderate'?'In 4–6 weeks':'In 6 months'}<br/>
                      <strong>Action:</strong> {result.severity==='High'?'Confirm all referrals are booked. Monitor therapy response closely.':result.severity==='Moderate'?'Ensure at least one therapy has started. Review behavioral changes.':'Continue monitoring. No immediate action required.'}
                    </div>
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {showShare&&<ShareModal patient={patient} visitIndex={vi} onClose={()=>setShowShare(false)} onShared={reload}/>}
    </Layout>
  );
}
