import React, { useState, useEffect, useContext } from 'react';
import { getPatients, deletePatient } from '../dataService';
import { AuthCtx } from '../App';
import Layout from '../components/Layout';
import { Card, Btn, Badge, StatusBadge, PageHeader } from '../components/UI';

function sc(s)  { return s==='High'?'red':s==='Moderate'?'amber':'green'; }
function scC(s) { return s==='High'?'var(--red)':s==='Moderate'?'var(--amber)':'var(--green)'; }

export default function PatientsList({ nav }) {
  const { user } = useContext(AuthCtx);
  const [patients,    setPatients]    = useState([]);
  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('all');
  const [expanded,    setExpanded]    = useState(null);
  const [delConfirm,  setDelConfirm]  = useState(null);

  useEffect(() => { getPatients(user?.id, user?.role).then(setPatients).catch(()=>{}); }, []);

  const lr  = p => p.visits?.[p.visits.length-1]?.result;
  const lv  = p => p.visits?.[p.visits.length-1];

  const handleDelete = (id) => {
    deletePatient(id).then(()=>setPatients(ps=>ps.filter(p=>p.id!==id))).catch(()=>{});
    setDelConfirm(null);
    if (expanded===id) setExpanded(null);
  };

  const filtered = patients
    .filter(p => {
      if (filter==='pending')  return p.status!=='complete';
      if (filter==='complete') return p.status==='complete';
      if (filter==='high')     return lr(p)?.severity==='High';
      return true;
    })
    .filter(p =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.parentName?.toLowerCase().includes(search.toLowerCase()) ||
      p.assignedDoctorName?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <Layout nav={nav} active="patients">
      <div className="anim">
        <PageHeader
          title="All Patients"
          subtitle={`${patients.length} total · ${patients.filter(p=>p.status==='complete').length} assessed · ${patients.filter(p=>lr(p)?.severity==='High').length} high risk`}
          actions={<Btn onClick={()=>nav('new-patient')}>+ New Patient</Btn>}
        />

        {/* Filters */}
        <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by patient name, parent or doctor…" style={{ padding:'8px 12px', border:'1px solid var(--border)', borderRadius:8, fontSize:13, fontFamily:'Inter,sans-serif', outline:'none', flex:1, minWidth:200, background:'#fff' }}/>
          {['all','pending','complete','high'].map(f=>(
            <button key={f} onClick={()=>setFilter(f)} style={{ padding:'8px 16px', borderRadius:8, border:'1px solid var(--border)', background:filter===f?'var(--blue2)':'#fff', color:filter===f?'#fff':'var(--text2)', cursor:'pointer', fontSize:13, fontFamily:'Inter,sans-serif', fontWeight:500 }}>
              {f==='all'?`All (${patients.length})`:f==='pending'?`Pending (${patients.filter(p=>p.status!=='complete').length})`:f==='complete'?`Assessed (${patients.filter(p=>p.status==='complete').length})`:`High Risk (${patients.filter(p=>lr(p)?.severity==='High').length})`}
            </button>
          ))}
        </div>

        {/* Patient cards */}
        {filtered.length===0 ? (
          <Card>
            <div style={{ padding:'60px', textAlign:'center' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>🩺</div>
              <div style={{ fontWeight:600, marginBottom:6 }}>{search||filter!=='all'?'No results found':'No patients yet'}</div>
              {!search && filter==='all' && <><div style={{ color:'var(--muted)', marginBottom:20 }}>Create your first patient to get started</div><Btn onClick={()=>nav('new-patient')}>+ New Patient</Btn></>}
            </div>
          </Card>
        ) : (
          filtered.map((p,i) => {
            const result   = lr(p);
            const lastVisit = lv(p);
            const isOpen   = expanded===p.id;

            return (
              <Card key={p.id} pad={0} style={{ overflow:'hidden', marginBottom:10, border:result?.severity==='High'?'1.5px solid var(--red-bd)':result?.severity==='Moderate'?'1.5px solid var(--amber-bd)':'1px solid var(--border)' }}>
                {/* Main row */}
                <div style={{ padding:'14px 18px', cursor:'pointer', background:isOpen?'#fafbfc':'#fff' }} onClick={()=>setExpanded(isOpen?null:p.id)}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, flexWrap:'wrap' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:12, flex:1, minWidth:200 }}>
                      {/* Avatar */}
                      <div style={{ width:40, height:40, borderRadius:'50%', background:result?.severity==='High'?'var(--red-lt)':result?.severity==='Moderate'?'var(--amber-lt)':'var(--blue-lt)', border:`2px solid ${result?.severity==='High'?'var(--red-bd)':result?.severity==='Moderate'?'var(--amber-bd)':'var(--blue-bd)'}`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:16, flexShrink:0, color:result?.severity==='High'?'var(--red)':result?.severity==='Moderate'?'var(--amber)':'var(--blue)' }}>
                        {p.name?.[0]}
                      </div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:15 }}>{p.name}</div>
                        <div style={{ fontSize:12, color:'var(--muted)' }}>{p.age} yrs · {p.gender} · Registered {new Date(p.createdAt).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
                      <StatusBadge status={p.status}/>
                      {result?.riskScore!=null && <span style={{ fontWeight:700, fontSize:14, color:scC(result.severity) }}>{result.riskScore}%</span>}
                      {result?.severity && <Badge color={sc(result.severity)}>{result.severity}</Badge>}
                      <span style={{ color:'var(--muted)', fontSize:11, transform:isOpen?'rotate(180deg)':'none', display:'inline-block', transition:'transform 0.2s' }}>▼</span>
                    </div>
                  </div>
                </div>

                {/* Expanded details */}
                {isOpen && (
                  <div style={{ borderTop:'1px solid var(--border)', padding:'16px 18px', background:'#fafbfc' }}>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
                      {[
                        ['Patient ID',   p.id?.slice(-8).toUpperCase()],
                        ['Doctor',       p.assignedDoctorName||'—'],
                        ['Parent',       p.parentName||'—'],
                        ['Phone',        p.parentPhone||'—'],
                        ['Family Hist.', p.familyHistory],
                        ['Genetic Markers', p.geneticMarkers||'—'],
                        ['Total Visits', p.visits?.length||0],
                        ['Last Visit',   lastVisit ? new Date(lastVisit.date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '—'],
                      ].map(([l,v])=>(
                        <div key={l} style={{ background:'#fff', borderRadius:8, padding:'8px 10px', border:'1px solid var(--border)' }}>
                          <div style={{ fontSize:11, color:'var(--muted)', marginBottom:2, textTransform:'uppercase', letterSpacing:'0.05em' }}>{l}</div>
                          <div style={{ fontSize:13, fontWeight:600, color:'var(--text)', textTransform:'capitalize' }}>{String(v)}</div>
                        </div>
                      ))}
                    </div>

                    {/* Visit history strip */}
                    {p.visits?.length>0 && (
                      <div style={{ marginBottom:14 }}>
                        <div style={{ fontSize:11, color:'var(--muted)', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:8 }}>Visit History</div>
                        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                          {p.visits.map((v,i)=>(
                            <div key={i} style={{ background:v.result?.riskScore?scC(v.result.severity)+'15':'var(--bg)', border:`1px solid ${v.result?.riskScore?scC(v.result.severity)+'40':'var(--border)'}`, borderRadius:8, padding:'6px 10px', fontSize:12 }}>
                              <div style={{ fontWeight:600 }}>Visit {i+1}</div>
                              <div style={{ color:'var(--muted)', fontSize:11 }}>{new Date(v.date).toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}</div>
                              {v.result?.riskScore && <div style={{ fontWeight:700, color:scC(v.result.severity) }}>{v.result.riskScore}%</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                      <Btn onClick={()=>nav('patient',{patient:p})}>View Patient →</Btn>
                      {result?.riskScore && <Btn variant="ghost" onClick={()=>nav('analysis',{patient:p})}>View Analysis</Btn>}
                      <Btn variant="danger" size="sm" onClick={()=>setDelConfirm(p.id)}>🗑 Delete</Btn>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}

        {/* Delete confirmation */}
        {delConfirm && (
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:999, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
            <div style={{ background:'#fff', borderRadius:14, padding:28, maxWidth:400, width:'100%', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
              <div style={{ fontSize:40, marginBottom:12, textAlign:'center' }}>🗑</div>
              <div style={{ fontWeight:700, fontSize:17, marginBottom:8, textAlign:'center' }}>Delete Patient Record?</div>
              <div style={{ color:'var(--text2)', fontSize:14, lineHeight:1.65, marginBottom:20, textAlign:'center' }}>
                This will permanently delete all records for <strong>{patients.find(p=>p.id===delConfirm)?.name}</strong> including all visits, analysis results and therapy bookings. This cannot be undone.
              </div>
              <div style={{ display:'flex', gap:10, justifyContent:'center' }}>
                <Btn variant="danger" onClick={()=>handleDelete(delConfirm)}>Yes, Delete</Btn>
                <Btn variant="ghost" onClick={()=>setDelConfirm(null)}>Cancel</Btn>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
