import React, { useContext } from 'react';
import { AuthCtx } from '../App';
import { HOSPITAL } from '../dataService';

export default function Layout({ children, nav, active }) {
  const { user, logout } = useContext(AuthCtx);

  const links =
    user?.role==='admin'      ? [{ id:'admin',icon:'⊞',label:'Overview' },{ id:'doctors',icon:'👨‍⚕️',label:'Doctors' },{ id:'therapists',icon:'🧑‍⚕️',label:'Therapists' }]
    : user?.role==='therapist'? [{ id:'therapist',icon:'⊞',label:'My Schedule' }]
    : [{ id:'doctor',icon:'⊞',label:'Dashboard' },{ id:'patients',icon:'👥',label:'Patients' }];

  const roleColor = user?.role==='therapist'?'#059669':user?.role==='admin'?'#7c3aed':'#2563eb';

  return (
    <div style={{ display:'flex', minHeight:'100vh' }}>
      <div style={{ width:220, background:'#0f172a', display:'flex', flexDirection:'column', position:'fixed', top:0, left:0, height:'100vh', zIndex:50 }}>
        <div style={{ padding:'20px 20px 16px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
            <div style={{ width:32, height:32, background:roleColor, borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>🧠</div>
            <div style={{ fontFamily:'Bricolage Grotesque,sans-serif', fontWeight:700, color:'#fff', fontSize:14, lineHeight:1.2 }}>ASD CurePath</div>
          </div>
          <div style={{ fontSize:11, color:'#64748b', paddingLeft:42 }}>{HOSPITAL.name}</div>
        </div>
        <div style={{ height:1, background:'#1e293b', margin:'0 16px' }}/>
        <nav style={{ padding:'12px 8px', flex:1 }}>
          {links.map(l=>(
            <button key={l.id} onClick={()=>nav(l.id)} style={{ width:'100%', display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:8, border:'none', cursor:'pointer', background:active===l.id?roleColor:'transparent', color:active===l.id?'#fff':'#94a3b8', fontFamily:'Inter,sans-serif', fontWeight:500, fontSize:14, marginBottom:2, transition:'all 0.15s', textAlign:'left' }}>
              <span style={{ fontSize:15 }}>{l.icon}</span>{l.label}
            </button>
          ))}
        </nav>
        <div style={{ padding:'12px 16px', borderTop:'1px solid #1e293b' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
            <div style={{ width:32, height:32, borderRadius:'50%', background:'#1e293b', display:'flex', alignItems:'center', justifyContent:'center', color:'#94a3b8', fontSize:14 }}>{user?.name?.[0]?.toUpperCase()}</div>
            <div style={{ overflow:'hidden' }}>
              <div style={{ color:'#e2e8f0', fontSize:13, fontWeight:500, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
              <div style={{ color:'#64748b', fontSize:11, textTransform:'capitalize' }}>{user?.role==='therapist'?user?.qualification||'Therapist':user?.role}</div>
            </div>
          </div>
          <button onClick={logout} style={{ width:'100%', background:'transparent', border:'1px solid #1e293b', color:'#64748b', padding:'7px', borderRadius:7, cursor:'pointer', fontFamily:'Inter,sans-serif', fontSize:13 }}>Sign out</button>
        </div>
      </div>
      <div style={{ marginLeft:220, flex:1, padding:'28px 32px', minHeight:'100vh' }}>{children}</div>
    </div>
  );
}
