import React, { useState, useEffect } from 'react';
import { getStats, HOSPITAL } from '../dataService';
import Layout from '../components/Layout';
import { Card, Btn, PageHeader } from '../components/UI';

export default function AdminDash({ nav }) {
  const [stats, setStats] = useState({});
  const load = () => getStats().then(setStats).catch(()=>{});
  useEffect(() => { load(); }, []);
  return (
    <Layout nav={nav} active="admin">
      <div className="anim">
        <PageHeader title="Hospital Overview" subtitle={HOSPITAL.name} actions={<Btn variant="ghost" size="sm" onClick={load}>↻ Refresh</Btn>}/>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:14, marginBottom:24 }}>
          {[['Active Doctors',stats.doctors||0,'var(--blue)','👨‍⚕️'],['Therapists',stats.therapists||0,'#7c3aed','🧑‍⚕️'],['Total Patients',stats.total||0,'var(--text)','👥'],['Assessments',stats.complete||0,'var(--green)','✅'],['High Risk',stats.highRisk||0,'var(--red)','⚠️']].map(([l,v,c,i])=>(
            <Card key={l} style={{ padding:'20px 22px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div><div style={{ fontSize:26,fontWeight:700,color:c,fontFamily:'Bricolage Grotesque,sans-serif',lineHeight:1 }}>{v}</div><div style={{ fontSize:13,color:'var(--text2)',marginTop:4 }}>{l}</div></div>
                <span style={{ fontSize:20 }}>{i}</span>
              </div>
            </Card>
          ))}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <Card style={{ padding:'22px 24px' }}>
            <div style={{ fontWeight:600,fontSize:15,marginBottom:6 }}>👨‍⚕️ Manage Doctors</div>
            <div style={{ fontSize:13,color:'var(--text2)',marginBottom:16,lineHeight:1.6 }}>Add, activate, or deactivate doctor accounts for your hospital.</div>
            <Btn onClick={()=>nav('doctors')}>Go to Doctors →</Btn>
          </Card>
          <Card style={{ padding:'22px 24px' }}>
            <div style={{ fontWeight:600,fontSize:15,marginBottom:6 }}>🧑‍⚕️ Manage Therapists</div>
            <div style={{ fontSize:13,color:'var(--text2)',marginBottom:16,lineHeight:1.6 }}>Add therapists to departments, set their working days and availability.</div>
            <Btn onClick={()=>nav('therapists')}>Go to Therapists →</Btn>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
