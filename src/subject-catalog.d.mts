export interface Subject { id: string; name: string; year: number; semester: number; category: string; referenceCode: string }
export const catalog: Subject[];
export function filterSubjects(year?: number, query?: string): Subject[];
