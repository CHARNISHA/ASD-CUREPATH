import React from 'react';

export function Btn({ children, onClick, variant='primary', size='md', disabled, type='button', full }) {
  const base = { fontFamily:'var(--font)', fontWeight:600, cursor:disabled?'not-allowed':'pointer', borderRadius:'var(--radius)', transition:'all 0.15s', display:'inline-flex', alignItems:'center', gap:6, whiteSpace:'nowrap', opacity:disabled?0.55:1, border:'none', width:full?'100%':'auto', justifyContent:full?'center':'flex-start', fontSize:size==='sm'?13:size==='lg'?15:14, padding:size==='sm'?'7px 14px':size==='lg'?'12px 24px':'9px 18px' };
  const v = { primary:{background:'var(--blue2)',color:'#fff',boxShadow:'0 1px 2px rgba(37,99,235,.25)'}, ghost:{background:'var(--white)',color:'var(--text2)',border:'1px solid var(--border)',boxShadow:'var(--shadow)'}, danger:{background:'var(--red-lt)',color:'var(--red)',border:'1px solid var(--red-bd)'}, success:{background:'var(--green-lt)',color:'var(--green)',border:'1px solid var(--green-bd)'} };
  return <button type={type} style={{...base,...v[variant]}} onClick={onClick} disabled={disabled}>{children}</button>;
}

export function Badge({ children, color='blue', dot }) {
  const m = { blue:{bg:'var(--blue-lt)',text:'var(--blue)',bd:'var(--blue-bd)'}, green:{bg:'var(--green-lt)',text:'var(--green)',bd:'var(--green-bd)'}, red:{bg:'var(--red-lt)',text:'var(--red)',bd:'var(--red-bd)'}, amber:{bg:'var(--amber-lt)',text:'var(--amber)',bd:'var(--amber-bd)'}, gray:{bg:'#f1f5f9',text:'var(--text2)',bd:'var(--border)'} };
  const c = m[color]||m.blue;
  return <span style={{ background:c.bg, color:c.text, border:`1px solid ${c.bd}`, padding:'3px 10px', borderRadius:100, fontSize:12, fontWeight:600, fontFamily:'var(--font)', display:'inline-flex', alignItems:'center', gap:5 }}>{dot&&<span style={{ width:6, height:6, borderRadius:'50%', background:c.text, flexShrink:0 }}/>}{children}</span>;
}

export function Card({ children, style, pad }) {
  return <div style={{ background:'var(--white)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', padding:pad??24, boxShadow:'var(--shadow)', ...style }}>{children}</div>;
}

export function Input({ label, hint, error, ...props }) {
  return (
    <div style={{ marginBottom:16 }}>
      {label&&<label style={{ display:'block', fontWeight:500, fontSize:13, color:'var(--text)', marginBottom:4 }}>{label}</label>}
      {hint&&<div style={{ fontSize:12, color:'var(--muted)', marginBottom:4 }}>{hint}</div>}
      <input style={{ width:'100%', padding:'9px 12px', border:`1px solid ${error?'var(--red)':'var(--border)'}`, borderRadius:'var(--radius)', fontSize:14, color:'var(--text)', background:'var(--white)', outline:'none', transition:'border-color 0.15s' }} {...props}/>
      {error&&<div style={{ fontSize:12, color:'var(--red)', marginTop:3 }}>{error}</div>}
    </div>
  );
}

export function Select({ label, hint, children, ...props }) {
  return (
    <div style={{ marginBottom:16 }}>
      {label&&<label style={{ display:'block', fontWeight:500, fontSize:13, color:'var(--text)', marginBottom:4 }}>{label}</label>}
      {hint&&<div style={{ fontSize:12, color:'var(--muted)', marginBottom:4 }}>{hint}</div>}
      <select style={{ width:'100%', padding:'9px 12px', border:'1px solid var(--border)', borderRadius:'var(--radius)', fontSize:14, color:'var(--text)', background:'var(--white)', outline:'none', cursor:'pointer' }} {...props}>{children}</select>
    </div>
  );
}

export function Spinner({ size=16, color='#fff' }) {
  return <span style={{ display:'inline-block', width:size, height:size, border:`2px solid ${color}40`, borderTopColor:color, borderRadius:'50%', animation:'spin 0.7s linear infinite' }}/>;
}

export function Divider({ my=16 }) { return <div style={{ height:1, background:'var(--border)', margin:`${my}px 0` }}/>; }

export function StatusBadge({ status }) {
  const m = { awaiting_form:{label:'Awaiting Form',color:'amber'}, form_submitted:{label:'Form Submitted',color:'blue'}, awaiting_analysis:{label:'Ready for Analysis',color:'blue'}, complete:{label:'Complete',color:'green'} };
  const s = m[status]||{label:status,color:'gray'};
  return <Badge color={s.color} dot>{s.label}</Badge>;
}

export function PageHeader({ title, subtitle, actions, back, onBack }) {
  return (
    <div style={{ marginBottom:24 }}>
      {back&&<button onClick={onBack} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--muted)', fontSize:13, marginBottom:8, display:'flex', alignItems:'center', gap:4, padding:0, fontFamily:'var(--font)' }}>← {back}</button>}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
        <div><h2 style={{ fontSize:22, fontWeight:700, marginBottom:2 }}>{title}</h2>{subtitle&&<p style={{ color:'var(--text2)', fontSize:14, margin:0 }}>{subtitle}</p>}</div>
        {actions&&<div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>{actions}</div>}
      </div>
    </div>
  );
}
