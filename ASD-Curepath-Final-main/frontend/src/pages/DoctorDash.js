import React, { useState, useEffect, useContext } from 'react';
import { getPatients, deletePatient } from '../dataService';
import { AuthCtx } from '../App';
import Layout from '../components/Layout';
import { Card, Btn, Badge, StatusBadge, PageHeader } from '../components/UI';

function sc(s){return s==='High'?'red':s==='Moderate'?'amber':'green';}
function scC(s){return s==='High'?'var(--red)':s==='Moderate'?'var(--amber)':'var(--green)';}

export default function DoctorDash({ nav }) {
  const { user } = useContext(AuthCtx);
  const [patients, setPatients] = useState([]);
  const [search,   setSearch]   = useState('');
  const load = () => getPatients(user?.id, user?.role).then(setPatients).catch(()=>{});
  useEffect(() => { load(); }, []);
  const del = (e,id) => { e.stopPropagation(); if(!window.confirm('Delete this patient?'))return; deletePatient(id).then(()=>setPatients(ps=>ps.filter(p=>p.id!==id))).catch(()=>{}); };
  const lr  = p => p.visits?.[p.visits.length-1]?.result;
  const high    = patients.filter(p=>lr(p)?.severity==='High');
  const awForm  = patients.filter(p=>p.status==='awaiting_form');
  const filtered = patients.filter(p=>p.name?.toLowerCase().includes(search.toLowerCase())||p.parentName?.toLowerCase().includes(search.toLowerCase()));
  return (
    <Layout nav={nav} active="doctor">
      <div className="anim">
        <PageHeader title={`Good morning, ${user?.name?.split(' ').slice(-1)[0]||'Doctor'}`} subtitle={`${user?.department||'Child Development'} — ${user?.hospital}`} actions={<Btn onClick={()=>nav('new-patient')}>+ New Patient</Btn>}/>
        {high.length>0&&<div style={{ background:'var(--red-lt)',border:'1px solid var(--red-bd)',borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',alignItems:'center',gap:10 }}><span style={{ fontSize:18 }}>🚨</span><span style={{ color:'#7f1d1d',fontSize:14 }}><strong>{high.length} patient{high.length>1?'s':''}</strong> flagged as high risk — immediate attention required.</span></div>}
        {awForm.length>0&&<div style={{ background:'var(--amber-lt)',border:'1px solid var(--amber-bd)',borderRadius:10,padding:'12px 16px',marginBottom:16,display:'flex',alignItems:'center',gap:10 }}><span style={{ fontSize:18 }}>⏳</span><span style={{ color:'#78350f',fontSize:14 }}><strong>{awForm.length} patient{awForm.length>1?'s':''}</strong> waiting for parent to fill the behavioral questionnaire.</span></div>}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:24 }}>
          {[['Total Patients',patients.length,'var(--text)','👥'],['Assessments Done',patients.filter(p=>p.status==='complete').length,'var(--green)','✅'],['Pending',patients.filter(p=>p.status!=='complete').length,'var(--amber)','⏳'],['High Risk',high.length,'var(--red)','⚠️']].map(([l,v,c,i])=>(
            <Card key={l} style={{ padding:'20px 22px' }}>
              <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start' }}>
                <div><div style={{ fontSize:28,fontWeight:700,color:c,fontFamily:'var(--font-head)',lineHeight:1 }}>{v}</div><div style={{ fontSize:13,color:'var(--text2)',marginTop:4 }}>{l}</div></div>
                <span style={{ fontSize:22 }}>{i}</span>
              </div>
            </Card>
          ))}
        </div>
        <Card pad={0} style={{ overflow:'hidden' }}>
          <div style={{ padding:'16px 20px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center',gap:12 }}>
            <div style={{ fontWeight:600,fontSize:15 }}>Patients</div>
            <div style={{ display:'flex',gap:10,alignItems:'center' }}>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name…" style={{ padding:'7px 12px',border:'1px solid var(--border)',borderRadius:8,fontSize:13,outline:'none',width:200,fontFamily:'var(--font)' }}/>
              <Btn variant="ghost" size="sm" onClick={load}>↻</Btn>
            </div>
          </div>
          {filtered.length===0?(
            <div style={{ padding:'60px',textAlign:'center' }}>
              <div style={{ fontSize:40,marginBottom:12 }}>🩺</div>
              <div style={{ fontWeight:600,fontSize:16,marginBottom:6 }}>{search?'No results':'No patients yet'}</div>
              {!search&&<><div style={{ color:'var(--muted)',marginBottom:20 }}>Create your first patient to get started</div><Btn onClick={()=>nav('new-patient')}>+ New Patient</Btn></>}
            </div>
          ):(
            <table style={{ width:'100%',borderCollapse:'collapse' }}>
              <thead><tr style={{ background:'#fafbfc',borderBottom:'1px solid var(--border)' }}>
                {['Patient','Age/Gender','Parent','Status','Risk','Severity','Visits',''].map(h=><th key={h} style={{ padding:'10px 16px',textAlign:'left',fontSize:11,fontWeight:600,color:'var(--muted)',letterSpacing:'0.07em',textTransform:'uppercase' }}>{h}</th>)}
              </tr></thead>
              <tbody>{filtered.map(p=>{const r=lr(p);return(
                <tr key={p.id} style={{ borderBottom:'1px solid var(--border)',cursor:'pointer',transition:'background 0.1s' }} onClick={()=>nav('patient',{patient:p})} onMouseEnter={e=>e.currentTarget.style.background='#f8faff'} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{ padding:'13px 16px' }}><div style={{ fontWeight:600 }}>{p.name}</div><div style={{ fontSize:11,color:'var(--muted)' }}>{new Date(p.createdAt).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</div></td>
                  <td style={{ padding:'13px 16px',color:'var(--text2)' }}>{p.age}y · {p.gender}</td>
                  <td style={{ padding:'13px 16px' }}><div style={{ fontSize:13 }}>{p.parentName||'—'}</div><div style={{ fontSize:11,color:'var(--muted)' }}>{p.parentPhone||''}</div></td>
                  <td style={{ padding:'13px 16px' }}><StatusBadge status={p.status}/></td>
                  <td style={{ padding:'13px 16px',fontWeight:700,color:r?.severity?scC(r.severity):'var(--muted)' }}>{r?.riskScore!=null?`${r.riskScore}%`:'—'}</td>
                  <td style={{ padding:'13px 16px' }}>{r?.severity?<Badge color={sc(r.severity)}>{r.severity}</Badge>:<span style={{ color:'var(--muted)' }}>—</span>}</td>
                  <td style={{ padding:'13px 16px',color:'var(--muted)',fontSize:13 }}>{p.visits?.length||0}</td>
                  <td style={{ padding:'13px 16px' }}><Btn variant="danger" size="sm" onClick={e=>del(e,p.id)}>Delete</Btn></td>
                </tr>
              );})}</tbody>
            </table>
          )}
        </Card>
      </div>
    </Layout>
  );
}
