import { useEffect, useState } from 'react';
type Theme = 'system' | 'light' | 'dark' | 'comfort';
type Preferences = { theme: Theme; greeting:boolean; motion:boolean; warmth: number; font: number };
const defaults: Preferences = { theme: 'system', greeting:true, motion:true, warmth: 35, font: 16 };
function read(): Preferences {
  try { const p = JSON.parse(localStorage.getItem('kunars-appearance') || '{}'); return { greeting:p.greeting!==false, motion:p.motion!==false, theme: ['system','light','dark','comfort'].includes(p.theme) ? p.theme : 'system', warmth: Number.isFinite(p.warmth) ? Math.min(100,Math.max(0,p.warmth)) : 35, font: [14,16,19,22].includes(p.font) ? p.font : 16 }; } catch { return defaults; }
}
export function useAppearance() {
  const [prefs,setPrefs] = useState(read);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { const root = document.documentElement; root.dataset.kmMotion = String(prefs.motion); root.dataset.theme = prefs.theme === 'system' ? (media.matches ? 'dark' : 'light') : prefs.theme; root.style.setProperty('--reading-size', `${prefs.font}px`); root.style.setProperty('--comfort-paper', `hsl(43 ${30+prefs.warmth*.35}% ${96-prefs.warmth*.14}%)`); root.style.setProperty('--comfort-field', `hsl(43 ${25+prefs.warmth*.3}% ${98-prefs.warmth*.10}%)`); };
    apply(); media.addEventListener('change',apply); try { localStorage.setItem('kunars-appearance', JSON.stringify(prefs)); } catch { /* settings remain for this session */ }
    return () => media.removeEventListener('change',apply);
  },[prefs]);
  return { prefs, setPrefs };
}
export type AppearanceSettings = ReturnType<typeof useAppearance>;
export function Appearance({settings}:{settings:AppearanceSettings}) {
  const {prefs,setPrefs}=settings;
  return <section className="sheet appearance"><h2>Appearance & reading comfort</h2><p className="muted">Choose how KuNars looks on this device.</p><label><input type="checkbox" checked={prefs.greeting} onChange={e=>setPrefs({...prefs,greeting:e.target.checked})}/> Show KuMare when opening KuNars</label><label><input type="checkbox" checked={prefs.motion} onChange={e=>setPrefs({...prefs,motion:e.target.checked})}/> Animate KuMare</label><div className="theme-grid">{([['system','System default'],['light','Light'],['dark','Dark'],['comfort','Eye comfort']] as const).map(([id,label])=><button key={id} className={'theme-option '+(prefs.theme===id?'selected':'')} aria-pressed={prefs.theme===id} onClick={()=>setPrefs({...prefs,theme:id})}><span className={'theme-swatch '+id}/>{label}</button>)}</div>{prefs.theme==='comfort'&&<label className="setting-label">Screen warmth: {prefs.warmth}%<input type="range" min="0" max="100" value={prefs.warmth} onChange={e=>setPrefs({...prefs,warmth:Number(e.target.value)})}/></label>}<label className="setting-label">Reading text size<select value={prefs.font} onChange={e=>setPrefs({...prefs,font:Number(e.target.value)})}><option value="14">Small</option><option value="16">Default</option><option value="19">Large</option><option value="22">Extra large</option></select></label><p className="reading muted">Eye comfort adjusts website colors for reading preference; it does not prevent eye damage. Take regular breaks.</p></section>;
}
