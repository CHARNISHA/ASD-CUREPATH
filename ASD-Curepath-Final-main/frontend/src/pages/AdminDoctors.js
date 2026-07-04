import React, { useState, useEffect } from 'react';
import { getDoctors, addDoctor, toggleUser, editUser, deleteUser, validateEmail, validateName, validatePassword, validatePhone } from '../dataService';
import Layout from '../components/Layout';
import { Card, Btn, Badge, PageHeader } from '../components/UI';

const BLANK = { name:'', email:'', password:'', department:'', phone:'' };

function Field({ label, required, error, children }) {
  return (
    <div style={{ marginBottom:16 }}>
      <label style={{ display:'block', fontWeight:500, fontSize:13, color:'#374151', marginBottom:5 }}>
        {label}{required&&<span style={{ color:'#dc2626', marginLeft:2 }}>*</span>}
      </label>
      {children}
      {error&&<div style={{ fontSize:12, color:'#dc2626', marginTop:4 }}>⚠ {error}</div>}
    </div>
  );
}

const inp = (hasErr) => ({ width:'100%', padding:'9px 12px', border:`1.5px solid ${hasErr?'#dc2626':'#d1d5db'}`, borderRadius:8, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', boxSizing:'border-box', background:'#fff' });

export default function AdminDoctors({ nav }) {
  const [doctors,    setDoctors]    = useState([]);
  const [mode,       setMode]       = useState(null);
  const [editId,     setEditId]     = useState(null);
  const [form,       setForm]       = useState(BLANK);
  const [errors,     setErrors]     = useState({});
  const [search,     setSearch]     = useState('');
  const [delConfirm, setDelConfirm] = useState(null);

  useEffect(() => { getDoctors().then(setDoctors).catch(e=>setErrors({general:e.message})); }, []);

  const set = (k,v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:''})); };

  const validate = () => {
    const e={};
    if (!form.name.trim())               e.name='Full name is required.';
    else if (!validateName(form.name))   e.name='Name should not contain numbers.';
    if (!form.email.trim())              e.email='Email is required.';
    else if (!validateEmail(form.email)) e.email='Please enter a valid email address.';
    if (mode==='add'&&!form.password)    e.password='Password is required.';
    else if (form.password&&!validatePassword(form.password)) e.password='Password must be at least 6 characters.';
    if (form.phone&&!validatePhone(form.phone)) e.phone='Please enter a valid phone number.';
    setErrors(e); return Object.keys(e).length===0;
  };

  const openAdd  = () => { setForm(BLANK); setErrors({}); setMode('add');  setEditId(null); };
  const openEdit = (d) => { setForm({name:d.name,email:d.email,password:'',department:d.department||'',phone:d.phone||''}); setErrors({}); setEditId(d.id); setMode('edit'); };
  const close    = () => { setMode(null); setEditId(null); setErrors({}); setForm(BLANK); };

  const handleSave = () => {
    if (!validate()) return;
    if (mode==='add') {
        addDoctor(form).then(d=>{ setDoctors(ds=>[d,...ds]); close(); }).catch(e=>setErrors({general:e.message}));
      } else {
        const data={name:form.name,email:form.email,department:form.department,phone:form.phone};
        if (form.password) data.password=form.password;
        editUser(editId,data).then(()=>{ setDoctors(ds=>ds.map(d=>d.id===editId?{...d,...data}:d)); close(); }).catch(e=>setErrors({general:e.message}));
      }
  };

  const handleToggle = (id) => { toggleUser(id).then(()=>getDoctors().then(setDoctors)).catch(()=>{}); };
  const handleDelete = (id)  => { deleteUser(id).then(()=>{ setDoctors(ds=>ds.filter(d=>d.id!==id)); setDelConfirm(null); }).catch(()=>{}); };

  const filtered = doctors.filter(d=>
    d.name?.toLowerCase().includes(search.toLowerCase())||
    d.email?.toLowerCase().includes(search.toLowerCase())||
    d.department?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout nav={nav} active="doctors">
      <div className="anim">
        <PageHeader title="Doctors & Clinicians" subtitle={`${doctors.length} total · ${doctors.filter(d=>d.isActive).length} active`}
          actions={!mode&&<Btn onClick={openAdd}>+ Add Doctor</Btn>}
        />

        {mode&&(
          <Card style={{ marginBottom:20, border:'1px solid var(--blue-bd)', background:'var(--blue-lt)' }}>
            <div style={{ fontWeight:700, fontSize:15, color:'var(--blue)', marginBottom:4 }}>{mode==='add'?'New Doctor Account':'Edit Doctor Account'}</div>
            <div style={{ fontSize:13, color:'#3b82f6', marginBottom:20 }}>
              {mode==='add'?'Create login credentials for the doctor. Share these with them privately.':'Update doctor details. Leave password blank to keep the existing password.'}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:0 }}>
              <Field label="Full Name" required error={errors.name}>
                <input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Dr. Full Name" autoComplete="new-password" style={inp(errors.name)}/>
              </Field>
              <div style={{ width:16 }}/>
              <Field label="Department" error={errors.department}>
                <input value={form.department} onChange={e=>set('department',e.target.value)} placeholder="e.g. Child Development & Neurology" autoComplete="new-password" style={inp(false)}/>
              </Field>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <Field label="Login Email" required error={errors.email}>
                <input value={form.email} onChange={e=>set('email',e.target.value)} placeholder="doctor@hospital.com" autoComplete="new-password" style={inp(errors.email)}/>
              </Field>
              <Field label="Phone Number" error={errors.phone}>
                <input value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="+91 98765 43210" autoComplete="new-password" style={inp(errors.phone)}/>
              </Field>
            </div>
            <Field label={mode==='add'?'Password':'New Password (leave blank to keep current)'} required={mode==='add'} error={errors.password}>
              <input type="password" value={form.password} onChange={e=>set('password',e.target.value)} placeholder={mode==='add'?'Minimum 6 characters':'Leave blank to keep current password'} autoComplete="new-password" style={{...inp(errors.password),maxWidth:300}}/>
            </Field>
            {errors.general&&<div style={{ background:'var(--red-lt)',border:'1px solid var(--red-bd)',borderRadius:8,padding:'10px 14px',color:'var(--red)',fontSize:13,marginBottom:14 }}>⚠ {errors.general}</div>}
            <div style={{ display:'flex', gap:10 }}>
              <Btn onClick={handleSave}>{mode==='add'?'Create Account':'Save Changes'}</Btn>
              <Btn variant="ghost" onClick={close}>Cancel</Btn>
            </div>
          </Card>
        )}

        <div style={{ marginBottom:16 }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, email or department…" style={{ width:'100%', padding:'9px 14px', border:'1px solid var(--border)', borderRadius:8, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', background:'#fff', boxSizing:'border-box' }}/>
        </div>

        <Card pad={0} style={{ overflow:'hidden' }}>
          <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', background:'#fafbfc', fontWeight:600, fontSize:15 }}>
            All Doctors ({filtered.length})
          </div>
          {filtered.length===0?(
            <div style={{ padding:'60px', textAlign:'center' }}>
              <div style={{ fontSize:40,marginBottom:12 }}>👨‍⚕️</div>
              <div style={{ fontWeight:600,marginBottom:6 }}>{search?'No results found':'No doctors yet'}</div>
              {!search&&<Btn onClick={openAdd} style={{ marginTop:8 }}>+ Add Doctor</Btn>}
            </div>
          ):(
            filtered.map((d,i)=>(
              <div key={d.id} style={{ borderBottom:i<filtered.length-1?'1px solid var(--border)':'none', padding:'16px 20px' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12, flexWrap:'wrap' }}>
                  <div style={{ flex:1, minWidth:220 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                      <div style={{ width:38,height:38,borderRadius:'50%',background:'var(--blue-lt)',border:'1px solid var(--blue-bd)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'var(--blue)',fontSize:16,flexShrink:0 }}>{d.name?.[0]}</div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:15 }}>{d.name}</div>
                        <div style={{ fontSize:12, color:'var(--muted)' }}>ID: {d.id?.slice(-6).toUpperCase()}</div>
                      </div>
                      <Badge color={d.isActive?'green':'gray'} dot>{d.isActive?'Active':'Inactive'}</Badge>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                      {[['📧 Email',d.email],['🏥 Department',d.department||'—'],['📞 Phone',d.phone||'—']].map(([l,v])=>(
                        <div key={l} style={{ background:'var(--bg)',borderRadius:8,padding:'8px 10px' }}>
                          <div style={{ fontSize:11,color:'var(--muted)',marginBottom:2 }}>{l}</div>
                          <div style={{ fontSize:13,fontWeight:500,wordBreak:'break-all' }}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:8, flexShrink:0, flexWrap:'wrap' }}>
                    <Btn variant="ghost" size="sm" onClick={()=>openEdit(d)}>✏ Edit</Btn>
                    <Btn variant={d.isActive?'danger':'success'} size="sm" onClick={()=>handleToggle(d.id)}>{d.isActive?'Deactivate':'Activate'}</Btn>
                    <Btn variant="danger" size="sm" onClick={()=>setDelConfirm(d.id)}>🗑 Delete</Btn>
                  </div>
                </div>
              </div>
            ))
          )}
        </Card>

        {delConfirm&&(
          <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:999,display:'flex',alignItems:'center',justifyContent:'center',padding:24 }}>
            <div style={{ background:'#fff',borderRadius:14,padding:28,maxWidth:400,width:'100%',boxShadow:'0 20px 60px rgba(0,0,0,0.2)',textAlign:'center' }}>
              <div style={{ fontSize:40,marginBottom:12 }}>🗑</div>
              <div style={{ fontWeight:700,fontSize:17,marginBottom:8 }}>Delete Doctor Account?</div>
              <div style={{ color:'var(--text2)',fontSize:14,lineHeight:1.65,marginBottom:20 }}>
                This will permanently delete the account for <strong>{doctors.find(d=>d.id===delConfirm)?.name}</strong>. This action cannot be undone.
              </div>
              <div style={{ display:'flex',gap:10,justifyContent:'center' }}>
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
