import React, { useState, useEffect } from 'react';
import { getSession, logout as doLogout } from './dataService';
import Login           from './pages/Login';
import AdminDash       from './pages/AdminDash';
import AdminDoctors    from './pages/AdminDoctors';
import AdminTherapists from './pages/AdminTherapists';
import DoctorDash      from './pages/DoctorDash';
import PatientsList    from './pages/PatientsList';
import PatientView     from './pages/PatientView';
import NewPatient      from './pages/NewPatient';
import Analysis        from './pages/Analysis';
import TherapistDash   from './pages/TherapistDash';
import ParentForm      from './pages/ParentForm';
import ParentReport    from './pages/ParentReport';

export const AuthCtx = React.createContext(null);

export default function App() {
  const [user,  setUser]  = useState(null);
  const [page,  setPage]  = useState('login');
  const [ctx,   setCtx]   = useState({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#/form/'))   { setPage('parent-form');   setCtx({ token: hash.replace('#/form/','') });                                          setReady(true); return; }
    if (hash.startsWith('#/report/')){ const p=hash.replace('#/report/','').split('/'); setPage('parent-report'); setCtx({ patientId:p[0], visitIndex:p[1] }); setReady(true); return; }
    // getSession is now async — checks backend token
    getSession().then(s => {
      if (s) { setUser(s); setPage(s.role==='admin'?'admin':s.role==='therapist'?'therapist':'doctor'); }
      setReady(true);
    });
  }, []);

  const handleLogin  = u => { setUser(u); setPage(u.role==='admin'?'admin':u.role==='therapist'?'therapist':'doctor'); };
  const handleLogout = () => { doLogout(); setUser(null); setPage('login'); };
  const nav = (to, data={}) => { setPage(to); setCtx(data); window.scrollTo(0,0); };

  if (!ready) return <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#94a3b8',fontFamily:'Inter,sans-serif' }}>Loading…</div>;

  return (
    <AuthCtx.Provider value={{ user, logout:handleLogout }}>
      {page==='login'          && <Login           onLogin={handleLogin} />}
      {page==='admin'          && <AdminDash        nav={nav} />}
      {page==='doctors'        && <AdminDoctors     nav={nav} />}
      {page==='therapists'     && <AdminTherapists  nav={nav} />}
      {page==='doctor'         && <DoctorDash       nav={nav} />}
      {page==='patients'       && <PatientsList     nav={nav} />}
      {page==='patient'        && <PatientView      nav={nav} patient={ctx.patient} />}
      {page==='new-patient'    && <NewPatient       nav={nav} />}
      {page==='analysis'       && <Analysis         nav={nav} patient={ctx.patient} />}
      {page==='therapist'      && <TherapistDash    nav={nav} />}
      {page==='parent-form'    && <ParentForm       token={ctx.token} />}
      {page==='parent-report'  && <ParentReport     patientId={ctx.patientId} visitIndex={ctx.visitIndex} />}
    </AuthCtx.Provider>
  );
}
