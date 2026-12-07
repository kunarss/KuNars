import { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import ConceptMaps from './concept-maps';
import Reviewer from './reviewer';

type Tool = 'reviewer'|'planner'|'map'|'graph'|'feynman'|'recall'|'cards'|'spacing'|'interleave'|'exam';
const tools: {id:Tool;title:string;description:string;icon:string}[] = [
  {id:'planner',title:'Study planner',description:'Plan your next review',icon:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4'},
  {id:'map',title:'Concept maps',description:'Connect related ideas',icon:'M12 5v6 M4 17v-6h16v6 M9 2h6v5H9z M1 17h6v5H1z M17 17h6v5h-6z'},
  {id:'graph',title:'Graphs',description:'See your study progress',icon:'M3 3v18h18 M6 16l5-6 4 3 6-8'},
  {id:'feynman',title:'Feynman technique',description:'Explain it simply',icon:'M4 4h16v14H9l-5 4z M8 8h8 M8 12h5'},
  {id:'recall',title:'Active recall',description:'Retrieve, then check',icon:'M12 2a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14z M9 23h6'},
  {id:'cards',title:'Flashcards',description:'Practice your own deck',icon:'M4 6h16v13H4z M7 3h16v13 M8 10h8 M8 14h5'},
  {id:'spacing',title:'Spaced repetition',description:'Schedule revisits',icon:'M20 7H4l4-4 M4 17h16l-4 4 M20 7v5 M4 17v-5'},
  {id:'interleave',title:'Interleaving',description:'Alternate study topics',icon:'M3 5h3l12 14h3 M3 19h3l5-6 M14 9l4-4h3 M18 2l3 3-3 3 M18 16l3 3-3 3'},
  {id:'exam',title:'Mock exam creator',description:'Build and test questions',icon:'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5'},
];
export default function StudyStudio({guard,openSubjects,onNote,db,owner,initialMapId}:{guard:{current:()=>boolean};openSubjects:()=>void;onNote:(title:string,body:string,mapId?:string)=>void;db:SupabaseClient;owner:string;initialMapId?:string}){
 const [tool,setTool]=useState<Tool|null>(initialMapId?'map':null);
 const mapGuard=useRef<()=>boolean>(()=>true);

 useEffect(()=>{guard.current=()=>mapGuard.current();return()=>{guard.current=()=>true}},[guard]);
 function back(){if(mapGuard.current())setTool(null)}
 return <div className="studio stack"><div className="section-row"><div><p className="eyebrow">Aral · Study Studio</p><h1>{tool==='map'?'Concept maps':tool==='reviewer'?'Reviewer Creator':'Study Studio'}</h1></div><button className="secondary" onClick={openSubjects}>Browse subjects</button></div>
 {tool?<><button className="text-button back" onClick={back}>← All study tools</button>{tool==='map'?<ConceptMaps db={db} owner={owner} guard={mapGuard} initialId={initialMapId} onNote={onNote}/>:<Reviewer guard={mapGuard}/>}</>:<><div className="studio-grid"><button className="studio-tile" onClick={()=>setTool('reviewer')}><strong>Reviewer Creator</strong><small>Write a study guide and export a PDF</small></button><button className="studio-tile" onClick={()=>setTool('map')}><strong>Concept maps</strong><small>Open your private map library</small></button></div><h2>Coming soon</h2><div className="studio-grid">{tools.filter(t=>t.id!=='map').map(t=><div key={t.id} className="studio-tile"><strong>{t.title}</strong><small>Coming soon</small></div>)}</div></>}</div>
}
