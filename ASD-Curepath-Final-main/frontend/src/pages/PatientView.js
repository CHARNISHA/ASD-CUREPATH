import React, { useState, useContext } from 'react';
import { getPatient, shareReport, scheduleFollowup } from '../dataService';
import { AuthCtx } from '../App';
import Layout from '../components/Layout';
import { Card, Btn, Badge, StatusBadge, PageHeader, Divider } from '../components/UI';

function sc(s){return s==='High'?'red':s==='Moderate'?'amber':s==='Low'?'green':'gray';}
function scC(s){return s==='High'?'var(--red)':s==='Moderate'?'var(--amber)':'var(--green)';}

export default function PatientView({ nav, patient:ip }) {
  const { user } = useContext(AuthCtx);
  const [patient,    setPatient]    = useState(ip);
  const [sharing,    setSharing]    = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [nextDate,   setNextDate]   = useState('');
  const [copied,     setCopied]     = useState(false);

  const reload = () => { getPatient(patient.id).then(f=>{ if(f) setPatient(f); }).catch(()=>{}); };
  const lv     = patient.visits?.[patient.visits.length-1];
  const vi     = (patient.visits?.length||1)-1;
  const result = lv?.result;
  const hasRes = !!result?.riskScore;
  const base   = `${window.location.origin}${window.location.pathname}`;
  const fLink  = `${base}#/form/${patient.activeFormToken}`;
  const rLink  = `${base}#/report/${patient.id}/${vi}`;

  const doShare = () => {
    setSharing(true);
    shareReport(patient.id, vi).then(u=>{ if(u) setPatient(u); }).catch(()=>{}); setSharing(false);
  };

  const doSchedule = () => {
    if (!nextDate) return;
    scheduleFollowup(patient.id, nextDate, user).then(u=>{ if(u) setPatient(u); }).catch(()=>{});
    setScheduling(false); setNextDate('');
  };

  const bookedCount = Object.values(lv?.referralStatus||{}).filter(r=>r.status==='booked').length;
  const lastSharedCount = lv?.lastSharedReferralCount||0;
  const hasNewBookings = lv?.reportShared && bookedCount > lastSharedCount;
  const canShare = hasRes && (!lv?.reportShared || hasNewBookings);

  return (
    <Layout nav={nav} active="doctor">
      <div className="anim">
        <PageHeader title={patient.name} subtitle={`${patient.age} yrs · ${patient.gender} · ${patient.hospitalName}`}
          back="Back to Dashboard" onBack={()=>nav('doctor')}
          actions={<div style={{display:'flex',gap:8}}>
            {canShare && <Btn variant="success" onClick={doShare} disabled={sharing}>{sharing?'Sharing…':hasNewBookings?'📤 Re-share Updated Report':'📤 Share Report with Parent'}</Btn>}
            {lv?.reportShared && !hasNewBookings && <Badge color="green">✓ Report Shared</Badge>}
          </div>}
        />
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
          <Card>
            <div style={{ fontWeight:600,fontSize:13,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:14 }}>Patient Details</div>
            {[['Name',patient.name],['Age',`${patient.age} years`],['Gender',patient.gender],['Family History',patient.familyHistory],['Genetic Markers',patient.geneticMarkers||'Unknown'],['Status',null]].map(([l,v])=>(
              <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:14 }}>
                <span style={{ color:'var(--text2)' }}>{l}</span>
                {l==='Status'?<StatusBadge status={patient.status}/>:<strong style={{ textTransform:'capitalize' }}>{v}</strong>}
              </div>
            ))}
          </Card>
          <Card>
            <div style={{ fontWeight:600,fontSize:13,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:14 }}>Parent / Caregiver</div>
            {[['Name',patient.parentName||'—'],['Phone',patient.parentPhone||'—'],['Email',patient.parentEmail||'—']].map(([l,v])=>(
              <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:14 }}>
                <span style={{ color:'var(--text2)' }}>{l}</span><strong>{v}</strong>
              </div>
            ))}
            <Divider my={12}/>
            {patient.status==='awaiting_form'&&<>
              <div style={{ fontSize:13,color:'var(--text2)',marginBottom:8 }}><strong>Questionnaire link</strong> — share with parent:</div>
              <div style={{ background:'var(--bg)',border:'1px solid var(--border)',borderRadius:8,padding:'9px 12px',fontSize:12,color:'var(--blue)',wordBreak:'break-all',marginBottom:8 }}>{fLink}</div>
              <div style={{ display:'flex',gap:8 }}>
                <Btn variant="ghost" size="sm" onClick={()=>{navigator.clipboard.writeText(fLink);setCopied(true);setTimeout(()=>setCopied(false),3000);}}>{copied?'✓ Copied!':'📋 Copy'}</Btn>
                <Btn variant="ghost" size="sm" onClick={()=>window.open(`https://wa.me/${patient.parentPhone?.replace(/\D/g,'')}?text=Please fill this form for ${patient.name}: ${fLink}`)}>📲 WhatsApp</Btn>
              </div>
            </>}
            {patient.status==='form_submitted'&&<div style={{ background:'var(--green-lt)',border:'1px solid var(--green-bd)',borderRadius:8,padding:'10px 12px',fontSize:13,color:'var(--green)' }}>✅ Parent has submitted the questionnaire</div>}
            {lv?.reportShared&&<>
              <div style={{ background:'var(--green-lt)',border:'1px solid var(--green-bd)',borderRadius:8,padding:'10px 12px',fontSize:13,color:'var(--green)',marginBottom:8 }}>✅ Report shared with parent on {new Date(lv.reportSharedAt).toLocaleDateString()}</div>
              <div style={{ background:'var(--bg)',border:'1px solid var(--border)',borderRadius:8,padding:'9px 12px',fontSize:12,color:'var(--blue)',wordBreak:'break-all',marginBottom:8 }}>{rLink}</div>
              <Btn variant="ghost" size="sm" onClick={()=>navigator.clipboard.writeText(rLink)}>📋 Copy Report Link</Btn>
            </>}
          </Card>
        </div>

        {hasRes&&<Card style={{ marginBottom:16, border:`1.5px solid ${scC(result.severity)}30`, background:result.severity==='High'?'var(--red-lt)':result.severity==='Moderate'?'var(--amber-lt)':'var(--green-lt)' }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12 }}>
            <div>
              <div style={{ fontSize:12,fontWeight:600,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Latest Screening Result</div>
              <div style={{ fontSize:22,fontWeight:700,color:scC(result.severity),fontFamily:'var(--font-head)',marginBottom:6 }}>{result.riskScore}% Risk Score — {result.severity} Severity</div>
              <div style={{ fontSize:13,color:'var(--text2)' }}>By {lv?.doctorName} · {new Date(lv?.date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}</div>
              {result.alertRequired&&<div style={{ marginTop:8,padding:'8px 12px',background:'rgba(220,38,38,0.1)',border:'1px solid var(--red-bd)',borderRadius:8,fontSize:12,color:'var(--red)' }}>🚨 HIGH RISK — Patient ID: {patient.id.slice(-6).toUpperCase()} · Immediate referral required · {new Date().toLocaleString()}</div>}
            </div>
            <Btn onClick={()=>nav('analysis',{patient})}>View Full Analysis →</Btn>
          </div>
        </Card>}

        {patient.status==='awaiting_form'&&<Card style={{ marginBottom:16, borderStyle:'dashed' }}>
          <div style={{ textAlign:'center',padding:'20px 0' }}>
            <div style={{ fontSize:36,marginBottom:10 }}>⏳</div>
            <div style={{ fontWeight:600,fontSize:16,marginBottom:6 }}>Waiting for parent to fill the questionnaire</div>
            <div style={{ color:'var(--text2)',fontSize:14,marginBottom:16 }}>Share the link above. Once submitted you can run the analysis.</div>
            <Btn variant="ghost" onClick={reload}>↻ Check for submission</Btn>
          </div>
        </Card>}

        {patient.status==='form_submitted'&&<Card style={{ marginBottom:16, background:'var(--blue-lt)', border:'1px solid var(--blue-bd)' }}>
          <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12 }}>
            <div><div style={{ fontWeight:600,fontSize:15,marginBottom:4 }}>✅ Form received — ready for clinical data</div><div style={{ color:'var(--text2)',fontSize:13 }}>Upload eye-tracking video and MRI scan, then run the AI analysis.</div></div>
            <Btn onClick={()=>nav('analysis',{patient})}>Add Clinical Data & Analyse →</Btn>
          </div>
        </Card>}

        <Card>
          <div style={{ fontWeight:600,fontSize:15,marginBottom:16 }}>Visit History</div>
          {patient.visits?.map((v,i)=>(
            <div key={i} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 0',borderBottom:i<patient.visits.length-1?'1px solid var(--border)':'none',flexWrap:'wrap',gap:8 }}>
              <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                <div style={{ width:36,height:36,borderRadius:'50%',background:'var(--bg)',border:'2px solid var(--blue-bd)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'var(--blue)',fontSize:13 }}>{i+1}</div>
                <div><div style={{ fontWeight:600,fontSize:14 }}>Visit {i+1} — {v.doctorName}</div><div style={{ fontSize:12,color:'var(--muted)' }}>{new Date(v.date).toLocaleDateString('en-GB',{day:'2-digit',month:'long',year:'numeric'})}</div></div>
              </div>
              <div style={{ display:'flex',gap:8,alignItems:'center' }}>
                {v.result?.riskScore&&<span style={{ fontWeight:700,color:scC(v.result.severity) }}>{v.result.riskScore}%</span>}
                {v.result?.severity&&<Badge color={sc(v.result.severity)}>{v.result.severity}</Badge>}
                {v.formSubmitted&&<Badge color="green">Form ✓</Badge>}
                {v.reportShared&&<Badge color="blue">Shared</Badge>}
              </div>
            </div>
          ))}
          <Divider/>
          {!scheduling
            ?<Btn variant="ghost" size="sm" onClick={()=>setScheduling(true)}>📅 Schedule Follow-up Visit</Btn>
            :<div style={{ display:'flex',gap:10,alignItems:'center',flexWrap:'wrap' }}>
              <input type="date" value={nextDate} onChange={e=>setNextDate(e.target.value)} style={{ padding:'8px 12px',border:'1px solid var(--border)',borderRadius:8,fontSize:14,fontFamily:'var(--font)',outline:'none' }}/>
              <Btn size="sm" onClick={doSchedule} disabled={!nextDate}>Confirm</Btn>
              <Btn variant="ghost" size="sm" onClick={()=>setScheduling(false)}>Cancel</Btn>
            </div>}
        </Card>
      </div>
    </Layout>
  );
}
