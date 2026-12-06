import { useState } from 'react';
import { filterSubjects } from './subject-catalog.mjs';
export const kuTalkPreview = import.meta.env.VITE_KUTALK_PREVIEW === 'enabled';
export default function KuTalk({ back }: { back: () => void }) {
  const [year, setYear] = useState(0);
  const [subject, setSubject] = useState('');
  const [question, setQuestion] = useState('');
  const [draft, setDraft] = useState<{ subject: string; question: string } | null>(null);
  const subjects = filterSubjects(year);
  return <div className="stack kutalk-preview">
    <button className="text-button back" onClick={back}>← Home</button>
    <header className="sheet stack kutalk-intro"><p className="eyebrow">KuTalk · Foundation preview</p><h1>Ask. Connect. Learn.</h1><p>Prepare academic questions for a future moderated group help board.</p><p className="small muted">Local prototype only. No questions are published, no users are matched, and no messages are sent.</p></header>
    <form className="sheet stack" onSubmit={e => { e.preventDefault(); const s = subjects.find(x=>x.id===subject); if(s && question.trim().length >= 10) setDraft({subject:s.name,question:question.trim()}); }}>
      <h2>Prepare a question</h2>
      <label>Year level<select value={year} onChange={e=>{setYear(Number(e.target.value));setSubject('');}}><option value={0}>All year levels</option>{[1,2,3,4].map(y=><option key={y} value={y}>Year {y}</option>)}</select></label>
      <label>Subject<select required value={subject} onChange={e=>setSubject(e.target.value)}><option value="">Choose a subject</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Academic question<textarea required minLength={10} maxLength={500} rows={4} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="What concept would you like to understand?"/></label>
      <p className="small muted">{question.length}/500 · Do not include names, contact details, real patient information or locations.</p>
      <button className="primary" disabled={!subject || question.trim().length<10}>Preview question</button>
    </form>
    {draft && <section className="sheet stack" aria-live="polite"><p className="eyebrow">Local draft · not published</p><h2>{draft.subject}</h2><p className="content-text">{draft.question}</p><button className="secondary" onClick={()=>{setDraft(null);setQuestion('');setSubject('');}}>Discard draft</button></section>}
    <section className="sheet stack"><h2>Future help board</h2><p className="muted small">Shared academic Q&A will require server-side access control, moderation and report handling. This preview does not support private or anonymous stranger chat.</p></section>
  </div>;
}
