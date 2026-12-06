export const colors = ['teal','blue','violet','rose','amber','green','slate'];
export const limits = {nodes:80, depth:12, title:100, detail:300, relation:60, body:60000};
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export function validMap(nodes){
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>limits.nodes)return false;
 const ids=new Map();
 for(const n of nodes){
  if(!n||typeof n!=='object'||typeof n.id!=='string'||!uuid.test(n.id)||ids.has(n.id)||!(n.parent===null||typeof n.parent==='string')||typeof n.title!=='string'||!n.title.trim()||n.title.length>limits.title||typeof n.detail!=='string'||n.detail.length>limits.detail||typeof n.relation!=='string'||n.relation.length>limits.relation||!colors.includes(n.color)||/\0/.test(n.title+n.detail+n.relation))return false;
  ids.set(n.id,n);
 }
 if(nodes.filter(n=>n.parent===null).length!==1)return false;
 for(const n of nodes){let p=n,seen=new Set();while(p.parent!==null){if(seen.has(p.id)||seen.size>=limits.depth)return false;seen.add(p.id);p=ids.get(p.parent);if(!p)return false;}}
 return true;
}
export function descendants(nodes,id){const result=new Set([id]);let changed=true;while(changed){changed=false;for(const n of nodes)if(result.has(n.parent)&&!result.has(n.id)){result.add(n.id);changed=true;}}return result;}
export function layout(nodes){
 const root=nodes.find(n=>n.parent===null);if(!root)return {positions:[],width:400,height:240};
 const positions=[];let leaf=0,maxDepth=0;
 function visit(n,depth){maxDepth=Math.max(maxDepth,depth);const children=nodes.filter(c=>c.parent===n.id);const ys=children.map(c=>visit(c,depth+1));const y=ys.length?(ys[0]+ys[ys.length-1])/2:32+leaf++*118;positions.push({id:n.id,x:28+depth*270,y});return y;}
 visit(root,0);return {positions,width:Math.max(400,28+(maxDepth+1)*270),height:Math.max(240,leaf*118+35)};
}
export function outline(nodes){const root=nodes.find(n=>n.parent===null);if(!root)return '';const lines=[];function visit(n,d){lines.push('  '.repeat(d)+(d?'• ':'')+(n.relation&&d?'['+n.relation+'] ':'')+n.title);if(n.detail.trim())lines.push('  '.repeat(d+1)+n.detail.replace(/\n/g,'\n'+'  '.repeat(d+1)));nodes.filter(c=>c.parent===n.id).forEach(c=>visit(c,d+1));}visit(root,0);return lines.join('\n');}
