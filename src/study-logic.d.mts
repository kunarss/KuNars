export function buildIntervals(date:string):string[];
export function rotateTopics(topics:string[],rounds:number):string[];
export function scoreQuiz(questions:{correct:number}[],responses:Record<number,number>):number;
export function parseScores(text:string):number[];
