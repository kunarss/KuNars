export type MapColor='teal'|'blue'|'violet'|'rose'|'amber'|'green'|'slate';
export type MapNode={id:string;parent:string|null;title:string;detail:string;relation:string;color:MapColor};
export const colors:MapColor[];
export const limits:{nodes:number;depth:number;title:number;detail:number;relation:number;body:number};
export function validMap(nodes:unknown):nodes is MapNode[];
export function descendants(nodes:MapNode[],id:string):Set<string>;
export function layout(nodes:MapNode[]):{positions:{id:string;x:number;y:number}[];width:number;height:number};
export function outline(nodes:MapNode[]):string;
