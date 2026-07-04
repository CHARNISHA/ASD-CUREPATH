import React, { useState, useEffect } from 'react';
import { getPatientByToken, submitParentForm } from '../dataService';

const QUESTIONS = [
  { id:'A1',  text:'Does your child make eye contact with familiar people?',    example:'For example: looks at you when you speak to them' },
  { id:'A2',  text:'Does your child respond when their name is called?',         example:'Try calling from across the room without gesturing' },
  { id:'A3',  text:'Does your child point to show interest in something?',       example:'e.g. pointing at a toy they want, or a dog outside' },
  { id:'A4',  text:'Does your child engage in pretend play?',                    example:'e.g. pretending to feed a doll or drive a toy car' },
  { id:'A5',  text:'Does your child use gestures like waving or nodding?',       example:'Waving goodbye, shaking head for "no", nodding for "yes"' },
  { id:'A6',  text:'Does your child show interest in other children?',           example:'Tries to join their play, or watches other kids with interest' },
  { id:'A7',  text:'When you point at something, does your child look at it?',   example:'Point at a picture or object — does your child look?' },
  { id:'A8',  text:'Does your child show unusual attachment to objects?',         example:'e.g. carrying the same toy everywhere, extreme distress if taken away' },
  { id:'A9',  text:'Does your child repeat words or phrases in an unusual way?', example:'Echoing what was just said, or repeating lines from TV' },
  { id:'A10', text:'Does your child have unusual reactions to senses?',           example:'e.g. very distressed by normal sounds, certain textures, or bright lights' },
];

const W   = { minHeight:'100vh', background:'#f8fafc', fontFamily:'Inter, sans-serif', padding:'24px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' };
const Box = { background:'#fff', borderRadius:16, boxShadow:'0 4px 24px rgba(0,0,0,0.08)', padding:'36px 40px', width:'100%', maxWidth:520 };

function Header({ childName }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:28 }}>
      <div style={{ width:38, height:38, background:'#2563eb', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🧠</div>
      <div>
        <div style={{ fontWeight:700, fontSize:15, fontFamily:'Bricolage Grotesque, sans-serif' }}>ASD CurePath</div>
        <div style={{ fontSize:12, color:'#94a3b8' }}>City General Hospital</div>
      </div>
    </div>
  );
}

export default function ParentForm({ token }) {
  const [step,       setStep]       = useState(0); // 0=loading, 1=intro, 2-11=questions, 12=done
  const [info,       setInfo]       = useState(null);
  const [responses,  setResponses]  = useState({});
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done,       setDone]       = useState(false);

  useEffect(() => {
    getPatientByToken(token)
      .then(p => {
        if (!p) { setError('This link is invalid or has already been used.'); setStep(12); return; }
        const lv = p.visits?.[p.visits.length-1];
        if (lv?.formSubmitted) { setInfo({ childName:p.name }); setStep(12); return; }
        setInfo({ childName:p.name, age:p.age });
        setStep(1);
      })
      .catch(() => { setError('This link is invalid or expired.'); setStep(12); });
  }, [token]);

  const answer = (val) => {
    const qId  = QUESTIONS[step-2].id;
    const newR = { ...responses, [qId]:val };
    setResponses(newR);
    if (step < 11) { setStep(s=>s+1); return; }
    // Last question — submit
    setSubmitting(true);
    submitParentForm(token, newR)
      .then(() => { setDone(true); setStep(12); })
      .catch(e => { setError(e.message||'Submission failed. Please try again.'); })
      .finally(() => setSubmitting(false));
  };

  // Loading
  if (step === 0) return (
    <div style={W}>
      <div style={Box}>
        <Header/>
        <div style={{ textAlign:'center', color:'#94a3b8', fontSize:14 }}>Loading…</div>
      </div>
    </div>
  );

  // Error or done
  if (step === 12) return (
    <div style={W}>
      <div style={Box}>
        <Header childName={info?.childName}/>
        {error ? (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:44, marginBottom:12 }}>❌</div>
            <div style={{ fontWeight:700, fontSize:18, color:'#dc2626', marginBottom:8 }}>Link Error</div>
            <div style={{ color:'#475569', fontSize:14, lineHeight:1.6 }}>{error}</div>
          </div>
        ) : (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:52, marginBottom:16 }}>{done?'🎉':'✅'}</div>
            <h2 style={{ fontFamily:'Bricolage Grotesque, sans-serif', fontWeight:700, fontSize:22, marginBottom:8 }}>
              {done?'Thank you!':'Already submitted'}
            </h2>
            <div style={{ color:'#475569', fontSize:14, lineHeight:1.7, marginBottom:20 }}>
              {done
                ? <>Your responses for <strong>{info?.childName}</strong> have been sent to the doctor. You will be notified once your child's report is ready.</>
                : <>This form for <strong>{info?.childName}</strong> has already been submitted. Your doctor will share the report with you soon.</>
              }
            </div>
            <div style={{ padding:'14px 16px', background:'#eff6ff', borderRadius:10, fontSize:13, color:'#1e40af' }}>
              If you have any questions, please contact your clinic directly.
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Intro screen
  if (step === 1) return (
    <div style={W}>
      <div style={Box}>
        <Header/>
        <h2 style={{ fontFamily:'Bricolage Grotesque, sans-serif', fontWeight:700, fontSize:22, marginBottom:8 }}>
          Hi! A quick form about {info?.childName}
        </h2>
        <p style={{ color:'#475569', fontSize:14, lineHeight:1.7, marginBottom:20 }}>
          Your doctor has asked you to answer <strong>10 short questions</strong> about your child's behavior at home.<br/><br/>
          There are <strong>no right or wrong answers</strong> — just answer honestly based on what you normally observe.
        </p>
        <div style={{ background:'#f8fafc', borderRadius:10, padding:'14px 16px', marginBottom:24, fontSize:13, color:'#475569', lineHeight:1.6 }}>
          ⏱ Takes about <strong>3–5 minutes</strong> &nbsp;·&nbsp; Your answers go directly to your doctor
        </div>
        <button onClick={() => setStep(2)} style={{ width:'100%', padding:'13px', background:'#2563eb', border:'none', borderRadius:10, color:'#fff', fontFamily:'Inter, sans-serif', fontWeight:600, fontSize:15, cursor:'pointer' }}>
          Start →
        </button>
      </div>
    </div>
  );

  // Question screen (steps 2–11)
  const qIndex   = step - 2;
  const q        = QUESTIONS[qIndex];
  const progress = (qIndex / 10) * 100;

  return (
    <div style={W}>
      <div style={Box}>
        <Header/>
        {/* Progress bar */}
        <div style={{ marginBottom:28 }}>
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'#94a3b8', marginBottom:8 }}>
            <span>Question {qIndex+1} of 10</span>
            <span>{qIndex} answered</span>
          </div>
          <div style={{ height:6, background:'#f1f5f9', borderRadius:3, overflow:'hidden' }}>
            <div style={{ height:'100%', background:'#2563eb', borderRadius:3, width:`${progress}%`, transition:'width 0.35s ease' }}/>
          </div>
          {/* Dots */}
          <div style={{ display:'flex', gap:4, marginTop:8, justifyContent:'center' }}>
            {QUESTIONS.map((qq,i) => (
              <div key={qq.id} style={{ width:8, height:8, borderRadius:'50%', background:responses[qq.id]?'#2563eb':i===qIndex?'#bfdbfe':'#e2e8f0', transition:'background 0.2s' }}/>
            ))}
          </div>
        </div>

        {/* Question */}
        <div style={{ marginBottom:28 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#2563eb', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:10 }}>{q.id}</div>
          <h3 style={{ fontFamily:'Bricolage Grotesque, sans-serif', fontWeight:700, fontSize:20, lineHeight:1.35, marginBottom:10 }}>{q.text}</h3>
          <div style={{ fontSize:13, color:'#94a3b8', fontStyle:'italic' }}>{q.example}</div>
        </div>

        {/* Answer buttons */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {[
            { val:'yes',       label:'Yes',       sub:'Regularly or often',    icon:'✓', color:'#059669', bg:'#f0fdf4', border:'#bbf7d0' },
            { val:'no',        label:'No',        sub:'Rarely or never',        icon:'✗', color:'#dc2626', bg:'#fef2f2', border:'#fecaca' },
            { val:'sometimes', label:'Sometimes', sub:'Occasionally or partly', icon:'~', color:'#b45309', bg:'#fffbeb', border:'#fde68a' },
          ].map(opt => (
            <button key={opt.val} onClick={() => !submitting && answer(opt.val)} disabled={submitting} style={{
              display:'flex', alignItems:'center', gap:14, padding:'14px 18px',
              border:`1.5px solid ${opt.border}`, borderRadius:12, background:opt.bg,
              cursor:submitting?'not-allowed':'pointer', textAlign:'left', transition:'all 0.12s',
              opacity:submitting?0.7:1, fontFamily:'Inter, sans-serif', width:'100%',
            }}>
              <span style={{ width:34, height:34, borderRadius:'50%', background:'#fff', border:`2px solid ${opt.border}`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:opt.color, fontSize:16, flexShrink:0 }}>{opt.icon}</span>
              <div>
                <div style={{ fontWeight:600, fontSize:15, color:opt.color }}>{opt.label}</div>
                <div style={{ fontSize:12, color:'#94a3b8' }}>{opt.sub}</div>
              </div>
            </button>
          ))}
        </div>

        {submitting && <div style={{ textAlign:'center', marginTop:16, color:'#94a3b8', fontSize:13 }}>Submitting your responses…</div>}

        {step > 2 && !submitting && (
          <button onClick={() => setStep(s=>s-1)} style={{ marginTop:16, background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:13, fontFamily:'Inter, sans-serif', display:'block' }}>
            ← Change previous answer
          </button>
        )}
      </div>
    </div>
  );
}
