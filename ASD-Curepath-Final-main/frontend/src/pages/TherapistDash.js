import React, { useState, useEffect, useContext } from 'react';
import { getTherapistSessions, addSessionNotes } from '../dataService';
import { AuthCtx } from '../App';
import Layout from '../components/Layout';
import { Card, Btn, Badge, PageHeader, Divider } from '../components/UI';

function sc(s){return s==='High'?'red':s==='Moderate'?'amber':'green';}
function scC(s){return s==='High'?'var(--red)':s==='Moderate'?'var(--amber)':'var(--green)';}

function SessionCard({ session, onNotesSaved }) {
  const [open,   setOpen]   = useState(false);
  const [notes,  setNotes]  = useState(session.sessionNotes||'');
  const [done,   setDone]   = useState(session.sessionDone||false);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);

  const today = new Date().toDateString();
  const sessDate = new Date(session.bookingDetails.date).toDateString();
  const isToday  = today === sessDate;
  const isPast   = new Date(session.bookingDetails.date) < new Date() && !isToday;
  const isFuture = new Date(session.bookingDetails.date) > new Date() && !isToday;

  const statusBg = session.sessionDone?'var(--green-lt)':isToday?'var(--blue-lt)':isPast?'var(--red-lt)':'var(--bg)';
  const statusBd = session.sessionDone?'var(--green-bd)':isToday?'var(--blue-bd)':isPast?'var(--red-bd)':'var(--border)';

 const save = () => {
  setSaving(true);
  addSessionNotes(
    session.patientId,
    session.visitIndex,
    session.therapy,
    notes,
    done
  )
  .then(() => onNotesSaved()) // ✅ FIXED
  .catch(() => {});

  setTimeout(() => {
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, 500);
};

  return (
    <div style={{ border:`1px solid ${statusBd}`, borderRadius:12, overflow:'hidden', marginBottom:10, background:statusBg }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'13px 16px', cursor:'pointer' }} onClick={()=>setOpen(o=>!o)}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:10, background:'#fff', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--blue)' }}>{new Date(session.bookingDetails.date).toLocaleDateString('en-GB',{day:'2-digit'})}</div>
              <div style={{ fontSize:9, color:'var(--muted)' }}>{new Date(session.bookingDetails.date).toLocaleDateString('en-GB',{month:'short'})}</div>
            </div>
          </div>
          <div>
            <div style={{ fontWeight:700, fontSize:14 }}>{session.patientName} <span style={{ fontWeight:400, color:'var(--muted)', fontSize:13 }}>· Age {session.patientAge}</span></div>
            <div style={{ fontSize:12, color:'var(--text2)', marginTop:1 }}>
              {session.therapy}
              {session.bookingDetails.slot&&<span style={{ marginLeft:8, color:'var(--muted)' }}>· {session.bookingDetails.slot}</span>}
              <span style={{ marginLeft:8 }}>{session.bookingDetails.mode==='online'?'🖥 Online':'🏥 In-Person'}</span>
            </div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
          {session.sessionDone && <Badge color="green">✓ Done</Badge>}
          {isToday && !session.sessionDone && <Badge color="blue" dot>Today</Badge>}
          {isPast && !session.sessionDone && <Badge color="red">Missed</Badge>}
          {isFuture && <Badge color="gray">Upcoming</Badge>}
          {session.severity && <Badge color={sc(session.severity)}>{session.severity} Risk</Badge>}
          <span style={{ color:'var(--muted)', fontSize:11, transform:open?'rotate(180deg)':'none', display:'inline-block' }}>▼</span>
        </div>
      </div>

      {open && (
        <div style={{ borderTop:'1px solid var(--border)', padding:'14px 16px', background:'#fff' }}>
          {/* Patient info */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:14 }}>
  {[
    ['Patient', `${session.patientName || 'N/A'} (${session.patientAge || '-'} yrs)`],

    ['Parent', `${session.parentName || 'N/A'} (${session.parentPhone || '-'})`],

    ['Referred by', session.doctorName || 'N/A'],

    ['Risk Score',
      session.riskScore
        ? `${session.riskScore}% (${session.severity || 'N/A'})`
        : 'N/A'
    ],

    ['Diagnosis', session.diagnosis || 'N/A'],

    ['Therapy', session.therapy || 'N/A'],

    ['Mode',
      session.bookingDetails?.mode === 'online'
        ? 'Online Video Session'
        : 'In-Person at Hospital'
    ],

    ['Date & Time',
      session.bookingDetails?.date
        ? `${new Date(session.bookingDetails.date).toLocaleDateString('en-GB',{
            day:'2-digit',
            month:'long',
            year:'numeric'
          })}${session.bookingDetails?.slot ? ' at ' + session.bookingDetails.slot : ''}`
        : 'N/A'
    ],
  ].map(([l, v]) => (
    <div key={l} style={{ background:'#f9fafb', borderRadius:10, padding:'10px 12px' }}>
      <div style={{ fontSize:11, color:'var(--muted)', marginBottom:2 }}>{l}</div>
      <div style={{ fontSize:13, fontWeight:600 }}>{v}</div>
    </div>
  ))}
</div>

          <Divider my={12}/>

          {/* Session notes */}
          <div style={{ fontWeight:600, fontSize:14, marginBottom:8 }}>Session Notes</div>
          <div style={{ fontSize:13, color:'var(--text2)', marginBottom:10 }}>
            Record your observations from this session. These notes will be visible to the referring doctor in the patient's progress monitoring.
          </div>
          <textarea
            value={notes} onChange={e=>setNotes(e.target.value)} rows={4}
            placeholder={`e.g. Child showed improvement in eye contact during this session. Responded to name 3 out of 5 times (improvement from last visit). Continued ABA reinforcement exercises. Parent was present and engaged. Recommend continuing current plan with increased frequency next month.`}
            style={{ width:'100%', padding:'10px 12px', border:'1px solid var(--border)', borderRadius:8, fontSize:13, fontFamily:'Inter,sans-serif', resize:'vertical', outline:'none', lineHeight:1.6, marginBottom:12 }}
          />

          {/* Mark as done */}
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
            <input type="checkbox" id={`done-${session.patientId}-${session.therapy}`} checked={done} onChange={e=>setDone(e.target.checked)} style={{ width:16, height:16, cursor:'pointer' }}/>
            <label htmlFor={`done-${session.patientId}-${session.therapy}`} style={{ fontSize:13, fontWeight:500, cursor:'pointer', color:'var(--text)' }}>Mark this session as completed</label>
          </div>

          <div style={{ display:'flex', gap:8 }}>
            <Btn onClick={save} disabled={saving}>
              {saving?'Saving…':saved?'✓ Saved!':'Save Session Notes'}
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TherapistDash({ nav }) {
  const { user } = useContext(AuthCtx);
  const [sessions,  setSessions]  = useState([]);
  const [filter,    setFilter]    = useState('all'); // all | today | upcoming | done

  const load = () => getTherapistSessions(user?.id).then(setSessions).catch(()=>{});
  useEffect(() => { load(); }, []);

  const today    = new Date().toDateString();
  const filtered = sessions.filter(s=>{
    const d = new Date(s.bookingDetails.date).toDateString();
    if(filter==='today')    return d===today&&!s.sessionDone;
    if(filter==='upcoming') return new Date(s.bookingDetails.date)>new Date()&&!s.sessionDone;
    if(filter==='done')     return s.sessionDone;
    return true;
  });

  const todayCount    = sessions.filter(s=>new Date(s.bookingDetails.date).toDateString()===today&&!s.sessionDone).length;
  const upcomingCount = sessions.filter(s=>new Date(s.bookingDetails.date)>new Date()&&!s.sessionDone).length;
  const doneCount     = sessions.filter(s=>s.sessionDone).length;

  return (
    <Layout nav={nav} active="therapist">
      <div className="anim">
        <PageHeader
          title={`Welcome, ${user?.name}`}
          subtitle={`${user?.qualification||'Therapist'} · ${user?.hospital}`}
        />

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:24 }}>
          {[['Total Sessions',sessions.length,'var(--text)','📋'],['Today',todayCount,'var(--blue)','📅'],['Upcoming',upcomingCount,'var(--amber)','⏳'],['Completed',doneCount,'var(--green)','✅']].map(([l,v,c,i])=>(
            <Card key={l} style={{ padding:'18px 20px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div><div style={{ fontSize:26, fontWeight:700, color:c, fontFamily:'Bricolage Grotesque,sans-serif', lineHeight:1 }}>{v}</div><div style={{ fontSize:13, color:'var(--text2)', marginTop:4 }}>{l}</div></div>
                <span style={{ fontSize:20 }}>{i}</span>
              </div>
            </Card>
          ))}
        </div>

        {/* Today alert */}
        {todayCount>0&&(
          <div style={{ background:'var(--blue-lt)', border:'1px solid var(--blue-bd)', borderRadius:10, padding:'12px 16px', marginBottom:16, display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:18 }}>📅</span>
            <span style={{ color:'#1e40af', fontSize:14 }}><strong>{todayCount} session{todayCount>1?'s':''} today</strong> — remember to add session notes after each session.</span>
          </div>
        )}

        {/* Filter */}
        <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
          {[['all','All Sessions'],['today','Today'],['upcoming','Upcoming'],['done','Completed']].map(([f,l])=>(
            <button key={f} onClick={()=>setFilter(f)} style={{ padding:'8px 16px', borderRadius:8, border:'1px solid var(--border)', background:filter===f?'var(--blue2)':'#fff', color:filter===f?'#fff':'var(--text2)', cursor:'pointer', fontSize:13, fontFamily:'Inter,sans-serif', fontWeight:500 }}>{l}</button>
          ))}
          <Btn variant="ghost" size="sm" onClick={load}>↻ Refresh</Btn>
        </div>

        {/* Sessions */}
        {filtered.length===0?(
          <Card>
            <div style={{ textAlign:'center', padding:'40px 20px' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>📋</div>
              <div style={{ fontWeight:600, fontSize:16, marginBottom:6 }}>No sessions {filter==='all'?'yet':filter==='today'?'today':filter==='upcoming'?'upcoming':'completed'}</div>
              <div style={{ color:'var(--muted)', fontSize:13 }}>Sessions will appear here once a doctor books a referral with you.</div>
            </div>
          </Card>
        ):(
          filtered.map((s,i)=><SessionCard key={`${s.patientId}-${s.therapy}-${i}`} session={s} onNotesSaved={load}/>)
        )}
      </div>
    </Layout>
  );
}