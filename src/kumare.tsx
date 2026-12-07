import {useEffect,useRef,useState} from 'react';
import {answer} from './kumare-guide.mjs';

type Props = {token:string; greeting:boolean; openStudio:()=>void};
export default function KuMare({token,greeting,openStudio}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [welcome,setWelcome]=useState(true);
  const [question,setQuestion]=useState('');
  const [reply,setReply]=useState('');
  const [remaining,setRemaining]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    if(greeting && welcome && !dialog.current?.open) dialog.current?.showModal();
  },[greeting,welcome]);
  async function chat(){
    setWelcome(false);
    if(!dialog.current?.open) dialog.current?.showModal();
    try {
      const res=await fetch('/api/kumare',{headers:{Authorization:'Bearer '+token}});
      if(res.ok) setRemaining((await res.json()).remaining);
    } catch { /* Local help remains available. */ }
  }
  async function ask(){
    if(busy||!question.trim()) return;
    setBusy(true);
    try {
      const res=await fetch('/api/kumare',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({question})});
      const data=await res.json();
      if(typeof data.remaining==='number') setRemaining(data.remaining);
      setReply(res.ok ? data.answer : (res.status===429?'Daily limit reached. ':'AI unavailable. ')+'Built-in guide: '+answer(question));
    } catch {setReply('Built-in guide: '+answer(question))}
    finally {setBusy(false)}
  }
  return <><button className="secondary" onClick={chat}>KuMare</button>
    <dialog className="sheet kumare" ref={dialog} aria-labelledby="km-title" onClose={()=>{setWelcome(false);setQuestion('');setReply('')}}>
      <img className="km-logo" src="/logo.svg" alt="" width="48" height="48"/>
      <h2 id="km-title">{welcome?'Anong gusto mong gawin today?':'Ask KuMare'}</h2>
      {welcome?<div className="stack"><button className="primary" onClick={()=>{dialog.current?.close();openStudio()}}>Open Study Studio</button><button className="secondary" onClick={chat}>Ask KuMare</button></div>:
      <form className="stack" onSubmit={e=>{e.preventDefault();ask()}}>
        <label>Ask about KuNars<input maxLength={300} value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Paano mag-save ng reviewer?"/></label>
        <small>Your question goes to Cloudflare AI. Leave out personal or patient details. AI answers can be inaccurate.</small>
        <button className="primary" disabled={busy||!question.trim()}>{busy?'Asking…':'Ask'}</button>
        <p role="status">{reply}</p>{remaining!==null&&<small>{remaining} daily requests remaining</small>}
      </form>}
      <button className="text-button" onClick={()=>dialog.current?.close()}>{welcome?'Maybe later':'Close'}</button>
    </dialog></>;
}
