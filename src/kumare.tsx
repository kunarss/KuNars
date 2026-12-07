import {useRef,useState} from 'react';
import {answer} from './kumare-guide.mjs';
export default function KuMare(){
 const dialog=useRef<HTMLDialogElement>(null);
 const [q,setQ]=useState(''),[result,setResult]=useState<{q:string;a:string}|null>(null);
 function ask(text:string){if(!text.trim())return;setResult({q:text.trim(),a:answer(text)});setQ('')}
 return <><button className="secondary" onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog">kuMare</button>
 <dialog ref={dialog} className="kumare sheet" aria-labelledby="kumare-title" onClose={()=>{setQ('');setResult(null)}}>
 <div className="section-row"><h2 id="kumare-title">kuMare</h2><button className="text-button" onClick={()=>dialog.current?.close()}>Close</button></div>
 <p>Kumusta! Which KuNars feature do you need help with?</p><p className="hint">Built-in help guide · Your question stays on this device.</p>
 <div className="form-row">{['How do I save a PDF?','Paano gumawa ng concept map?','Where are my notes?'].map(s=><button className="secondary" key={s} onClick={()=>ask(s)}>{s}</button>)}</div>
 <div aria-live="polite">{result&&<><p><strong>{result.q}</strong></p><p>{result.a}</p></>}</div>
 <form className="stack" onSubmit={e=>{e.preventDefault();ask(q)}}><label>Ask about KuNars<input maxLength={300} value={q} onChange={e=>setQ(e.target.value)} placeholder="Halimbawa: paano mag-print?"/></label><button className="primary" disabled={!q.trim()}>Ask kuMare</button></form></dialog></>;
}
