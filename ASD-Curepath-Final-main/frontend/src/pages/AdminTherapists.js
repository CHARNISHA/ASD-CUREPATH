import React, { useState, useEffect } from 'react';
import { getTherapists, addTherapist, toggleUser, editUser, deleteUser, validateEmail, validateName, validatePassword, validatePhone, sortDays, HOSPITAL } from '../dataService';
import Layout from '../components/Layout';
import { Card, Btn, Badge, PageHeader } from '../components/UI';

const DAYS  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DEPTS = Object.entries(HOSPITAL.departments).map(([k,v])=>({value:k,label:v.name}));
const BLANK = { name:'', email:'', password:'', qualification:'', department:'behavioral', phone:'', availableDays:[] };

function Field({ label, required, hint, error, children }) {
  return (
    <div style={{ marginBottom:16 }}>
      <label style={{ display:'block', fontWeight:500, fontSize:13, color:'#374151', marginBottom:4 }}>
        {label}{required&&<span style={{ color:'#dc2626', marginLeft:2 }}>*</span>}
      </label>
      {hint&&<div style={{ fontSize:11, color:'#9333ea', marginBottom:4 }}>{hint}</div>}
      {children}
      {error&&<div style={{ fontSize:12, color:'#dc2626', marginTop:4 }}>⚠ {error}</div>}
    </div>
  );
}

const inp = (hasErr) => ({ width:'100%', padding:'9px 12px', border:`1.5px solid ${hasErr?'#dc2626':'#d1d5db'}`, borderRadius:8, fontSize:14, fontFamily:'Inter,sans-serif', outline:'none', boxSizing:'border-box', background:'#fff' });

export default function AdminTherapists({ nav }) {
  const [therapists, setTherapists] = useState([]);
  const [mode,       setMode]       = useState(null);
  const [editId,     setEditId]     = useState(null);
  const [form,       setForm]       = useState(BLANK);
  const [errors,     setErrors]     = useState({});
  const [search,     setSearch]     = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [delConfirm, setDelConfirm] = useState(null);

  useEffect(() => { getTherapists().then(setTherapists).catch(e=>setErrors({general:e.message})); }, []);

  const set = (k,v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:''})); };
  const toggleDay = d => set('availableDays', sortDays(form.availableDays.includes(d)?form.availableDays.filter(x=>x!==d):[...form.availableDays,d]));

  const validate = () => {
    const e={};
    if (!form.name.trim())               e.name='Full name is required.';
    else if (!validateName(form.name))   e.name='Name should not contain numbers.';
    if (!form.email.trim())              e.email='Email is required.';
    else if (!validateEmail(form.email)) e.email='Please enter a valid email address.';
    if (!form.qualification.trim())      e.qualification='Qualification is required.';
    if (mode==='add'&&!form.password)    e.password='Password is required.';
    else if (form.password&&!validatePassword(form.password)) e.password='Password must be at least 6 characters.';
    if (form.phone&&!validatePhone(form.phone)) e.phone='Please enter a valid phone number.';
    if (form.availableDays.length===0)   e.availableDays='Please select at least one working day.';
    setErrors(e); return Object.keys(e).length===0;
  };

  const openAdd  = () => { setForm(BLANK); setErrors({}); setMode('add');  setEditId(null); };
  const openEdit = (t) => {
    // API returns email directly on the therapist object
    setForm({ name:t.name||'', email:t.email||'', password:'', qualification:t.qualification||'', department:t.department||'behavioral', phone:t.phone||'', availableDays:sortDays(t.availableDays||[]) });
    setErrors({}); setEditId(t.id); setMode('edit');
  };
  const close = () => { setMode(null); setEditId(null); setErrors({}); setForm(BLANK); };

  const handleSave = () => {
    if (!validate()) return;
    if (mode==='add') {
        addTherapist(form).then(t=>{ setTherapists(ts=>[...ts,t]); close(); }).catch(e=>setErrors({general:e.message}));
      } else {
        const data={name:form.name,email:form.email,qualification:form.qualification,department:form.department,phone:form.phone,availableDays:sortDays(form.availableDays)};
        if(form.password) data.password=form.password;
        editUser(editId,data).then(()=>{ getTherapists().then(setTherapists); close(); }).catch(e=>setErrors({general:e.message}));
      }
  };

  const handleToggle = (id) => { toggleUser(id).then(()=>getTherapists().then(setTherapists)).catch(()=>{}); };
  const handleDelete = (id)  => { deleteUser(id).then(()=>{ setTherapists(ts=>ts.filter(t=>t.id!==id)); setDelConfirm(null); }).catch(()=>{}); };

  const filtered = therapists
    .filter(t=>deptFilter==='all'||t.department===deptFilter)
    .filter(t=>t.name?.toLowerCase().includes(search.toLowerCase())||t.qualification?.toLowerCase().includes(search.toLowerCase()));

  return (
    <Layout nav={nav} active="therapists">
      <div className="anim">
        <PageHeader title="Therapists" subtitle={`${therapists.length} total · ${therapists.filter(t=>t.isActive).length} active`}
          actions={!mode&&<Btn onClick={openAdd}>+ Add Therapist</Btn>}
        />

        {mode&&(
          <Card style={{ marginBottom:20, border:'1px solid #e9d5ff', background:'#faf5ff' }}>
            <div style={{ fontWeight:700,fontSize:15,color:'#7c3aed',marginBottom:4 }}>{mode==='add'?'New Therapist Account':'Edit Therapist Account'}</div>
            <div style={{ fontSize:13,color:'#9333ea',marginBottom:20 }}>{mode==='add'?'Create login credentials. Share with the therapist privately.':'Update therapist details. Leave password blank to keep existing password.'}</div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
              <Field label="Full Name" required error={errors.name}><input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="e.g. Ms. Deepa Raj" autoComplete="new-password" style={inp(errors.name)}/></Field>
              <Field label="Qualification" required error={errors.qualification}><input value={form.qualification} onChange={e=>set('qualification',e.target.value)} placeholder="e.g. BCBA, SLP, OT" autoComplete="new-password" style={inp(errors.qualification)}/></Field>
              <Field label="Login Email" required error={errors.email}><input value={form.email} onChange={e=>set('email',e.target.value)} placeholder="therapist@hospital.com" autoComplete="new-password" style={inp(errors.email)}/></Field>
              <Field label="Phone Number" error={errors.phone}><input value={form.phone} onChange={e=>set('phone',e.target.value)} placeholder="+91 98765 43210" autoComplete="new-password" style={inp(errors.phone)}/></Field>
              <Field label={mode==='add'?'Password':'New Password'} required={mode==='add'} error={errors.password}><input type="password" value={form.password} onChange={e=>set('password',e.target.value)} placeholder={mode==='add'?'Minimum 6 characters':'Leave blank to keep current'} autoComplete="new-password" style={inp(errors.password)}/></Field>
              <Field label="Department" required><select value={form.department} onChange={e=>set('department',e.target.value)} style={{...inp(false),cursor:'pointer'}}>{DEPTS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select></Field>
            </div>
            <Field label="Working Days" required hint="Doctors will only see this therapist available on these days when booking sessions." error={errors.availableDays}>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {DAYS.map(d=>(
                  <button key={d} type="button" onClick={()=>toggleDay(d)} style={{ padding:'8px 16px',borderRadius:8,cursor:'pointer',fontFamily:'Inter,sans-serif',fontWeight:600,fontSize:13,border:`1.5px solid ${form.availableDays.includes(d)?'#7c3aed':'#d1d5db'}`,background:form.availableDays.includes(d)?'#ede9fe':'#fff',color:form.availableDays.includes(d)?'#7c3aed':'#6b7280',transition:'all 0.1s' }}>{d}</button>
                ))}
              </div>
              {form.availableDays.length>0&&<div style={{ fontSize:12,color:'#7c3aed',marginTop:6 }}>✓ {sortDays(form.availableDays).join(' · ')}</div>}
            </Field>
            {errors.general&&<div style={{ background:'var(--red-lt)',border:'1px solid var(--red-bd)',borderRadius:8,padding:'10px 14px',color:'var(--red)',fontSize:13,marginBottom:14 }}>⚠ {errors.general}</div>}
            <div style={{ display:'flex', gap:10 }}>
              <Btn onClick={handleSave}>{mode==='add'?'Create Account':'Save Changes'}</Btn>
              <Btn variant="ghost" onClick={close}>Cancel</Btn>
            </div>
          </Card>
        )}

        {/* Filters */}
        <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search therapists…" style={{ padding:'8px 12px',border:'1px solid var(--border)',borderRadius:8,fontSize:13,fontFamily:'Inter,sans-serif',outline:'none',flex:1,minWidth:180,background:'#fff' }}/>
          <select value={deptFilter} onChange={e=>setDeptFilter(e.target.value)} style={{ padding:'8px 12px',border:'1px solid var(--border)',borderRadius:8,fontSize:13,fontFamily:'Inter,sans-serif',outline:'none',cursor:'pointer',background:'#fff' }}>
            <option value="all">All Departments</option>
            {DEPTS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>

        {/* List by department */}
        {DEPTS.map(dept=>{
          const list=filtered.filter(t=>t.department===dept.value);
          if(deptFilter!=='all'&&deptFilter!==dept.value) return null;
          return(
            <Card key={dept.value} pad={0} style={{ overflow:'hidden', marginBottom:16 }}>
              <div style={{ padding:'14px 20px',borderBottom:'1px solid var(--border)',background:'#fafbfc',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
                <div>
                  <div style={{ fontWeight:600,fontSize:15 }}>{dept.label}</div>
                  <div style={{ fontSize:12,color:'var(--muted)' }}>{HOSPITAL.departments[dept.value]?.floor} · {HOSPITAL.departments[dept.value]?.ext} · {HOSPITAL.departments[dept.value]?.hours}</div>
                </div>
                <Badge color={list.filter(t=>t.isActive).length>0?'green':'gray'}>{list.length} therapist{list.length!==1?'s':''}</Badge>
              </div>
              {list.length===0?(
                <div style={{ padding:'24px',textAlign:'center',color:'var(--muted)',fontSize:13 }}>No therapists in this department yet.</div>
              ):(
                list.map((t,i)=>(
                  <div key={t.id} style={{ borderBottom:i<list.length-1?'1px solid var(--border)':'none',padding:'16px 20px' }}>
                    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:12,flexWrap:'wrap' }}>
                      <div style={{ flex:1,minWidth:220 }}>
                        <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:10 }}>
                          <div style={{ width:38,height:38,borderRadius:'50%',background:'#faf5ff',border:'1px solid #e9d5ff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#7c3aed',fontSize:16,flexShrink:0 }}>{t.name?.[0]}</div>
                          <div>
                            <div style={{ fontWeight:700,fontSize:15 }}>{t.name}</div>
                            <div style={{ fontSize:12,color:'var(--muted)' }}>{t.qualification}</div>
                          </div>
                          <Badge color={t.isActive?'green':'gray'} dot>{t.isActive?'Active':'Inactive'}</Badge>
                        </div>
                        {/* All details */}
                        <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginBottom:10 }}>
                          {[
                              ['📧 Email',t.email||'—'],
                              ['📞 Phone',t.phone||'—'],
                              ['📍 Location',HOSPITAL.departments[t.department]?.floor||'—'],
                          ].map(([l,v])=>(
                            <div key={l} style={{ background:'var(--bg)',borderRadius:8,padding:'8px 10px' }}>
                              <div style={{ fontSize:11,color:'var(--muted)',marginBottom:2 }}>{l}</div>
                              <div style={{ fontSize:13,fontWeight:500,wordBreak:'break-all' }}>{v}</div>
                            </div>
                          ))}
                        </div>
                        {/* Working days — always in correct order */}
                        <div>
                          <div style={{ fontSize:11,color:'var(--muted)',fontWeight:600,textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Working Days</div>
                          <div style={{ display:'flex',gap:4,flexWrap:'wrap' }}>
                            {DAYS.map(d=>(
                              <span key={d} style={{ padding:'3px 10px',borderRadius:100,fontSize:11,fontWeight:600,background:t.availableDays?.includes(d)?'var(--blue-lt)':'#f1f5f9',color:t.availableDays?.includes(d)?'var(--blue)':'#9ca3af',border:`1px solid ${t.availableDays?.includes(d)?'var(--blue-bd)':'#e5e7eb'}` }}>{d}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div style={{ display:'flex',gap:8,flexShrink:0,flexWrap:'wrap' }}>
                        <Btn variant="ghost" size="sm" onClick={()=>openEdit(t)}>✏ Edit</Btn>
                        <Btn variant={t.isActive?'danger':'success'} size="sm" onClick={()=>handleToggle(t.id)}>{t.isActive?'Deactivate':'Activate'}</Btn>
                        <Btn variant="danger" size="sm" onClick={()=>setDelConfirm(t.id)}>🗑 Delete</Btn>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </Card>
          );
        })}

        {delConfirm&&(
          <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:999,display:'flex',alignItems:'center',justifyContent:'center',padding:24 }}>
            <div style={{ background:'#fff',borderRadius:14,padding:28,maxWidth:400,width:'100%',boxShadow:'0 20px 60px rgba(0,0,0,0.2)',textAlign:'center' }}>
              <div style={{ fontSize:40,marginBottom:12 }}>🗑</div>
              <div style={{ fontWeight:700,fontSize:17,marginBottom:8 }}>Delete Therapist Account?</div>
              <div style={{ color:'var(--text2)',fontSize:14,lineHeight:1.65,marginBottom:20 }}>This will permanently delete <strong>{therapists.find(t=>t.id===delConfirm)?.name}</strong>'s account. This cannot be undone.</div>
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
