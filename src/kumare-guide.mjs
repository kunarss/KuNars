// Order specific troubleshooting topics before general destinations.
const topics=[
 [/\b(pdf|print|imprenta)\b/, 'Give your reviewer a title and add section content, tap Print / Save PDF, then choose Save as PDF in the print destination menu.'],
 [/\b(html|offline copy)\b/, 'In Reviewer Creator, add a title and section content, then tap Download HTML for a copy you can read offline.'],
 [/\b(draft|drafts|nawala)\b.*\breviewer\b|\breviewer\b.*\b(save|saved|draft|nawala)\b/, 'Reviewer drafts stay in the open page, so export HTML or PDF before closing or leaving it.'],
 [/\b(table|tables|column|row|talahanayan)\b/, 'In a reviewer section, expand Comparison table, enter your column headings, and use Add row or Add column.'],
 [/\b(reviewer|reviewers|template|mnemonic|mnemonics)\b/, 'From Home, tap Open Study Studio → Reviewer Creator, enter a title, then add a headline, definition, example, study technique or mnemonic.'],
 [/\b(map|maps|subtopic|branch|concept)\b/, 'Open Study Studio → Concept maps, open a map, select a concept, then tap + Subtopic to add a branch.'],
 [/\b(note|notes|notebook|tala)\b/, 'Open Workspace to create or reopen a private note, and check its save status before leaving.'],
 [/\b(profile|username|avatar|pangalan)\b/, 'Open Profile to edit your display name, username or avatar, then save your profile.'],
 [/\b(dark|theme|appearance|comfort|font)\b/, 'Open Settings → Appearance to choose your theme or adjust reading text size.'],
 [/\b(pulse|pulsed|community|post|reply|comment)\b/, 'Open Community to ask a nursing study question, reply to a discussion or tap Pulse on a post.'],
 [/\b(flashcards?|exam|exams|planner|feynman|graphs?|interleaving|spaced repetition|active recall)\b/, 'That Study Studio tool is marked Coming soon in this release; Concept Maps and Reviewer Creator are available now.'],
 [/\b(studio|simula|start)\b/, 'From Home, tap Open Study Studio and choose Concept maps or Reviewer Creator.']
];
export function answer(question){const q=question.toLowerCase().normalize('NFKC').replace(/[-_/]/g,' ');return topics.find(([pattern])=>pattern.test(q))?.[1]??'I can help with KuNars pages. Which feature are you using, and what are you trying to do?';}

export const guide = topics.map(([, text]) => text).join("\n");
