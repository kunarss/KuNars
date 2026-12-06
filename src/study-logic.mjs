export function buildIntervals(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return [];const start=new Date(date+'T00:00:00Z');if(!Number.isFinite(start.getTime())||start.toISOString().slice(0,10)!==date)return [];return [0,1,3,7,14,30].map(n=>new Date(start.getTime()+n*86400000).toISOString().slice(0,10));}
export function rotateTopics(topics,rounds){return Array.from({length:Math.max(0,Math.min(4,Math.trunc(rounds)||0))},()=>topics).flat();}
export function scoreQuiz(questions,responses){return questions.reduce((n,q,i)=>n+(responses[i]===q.correct?1:0),0);}
export function parseScores(text){return text.split(/[,\n]/).map(s=>s.trim()).filter(Boolean).map(Number).filter(n=>Number.isFinite(n)&&n>=0&&n<=100).slice(0,20);}
