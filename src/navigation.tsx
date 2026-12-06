export const sections = [
  'Home',
  'Community',
  'Academic',
  'Workspace',
  'My Profile',
] as const;
const icons = {
  Home: 'm3 10 9-7 9 7 M5 9v11h5v-6h4v6h5V9',
  Community: 'M3 5h14v10H8l-4 4v-4H3z M20 8v10h-4l-2 2',
  Academic: 'M12 7Q7 3 2 5v13q5-2 10 2 5-4 10-2V5q-5-2-10 2v13',
  Workspace: 'M5 3h14v18H5z M8 3v18 M11 8h5 M11 12h5',
  'My Profile': 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2q0-5 8-5t8 5v2',
  Pulse: 'M2 12h5l4-7 3 14 4-7h4',
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}
export const subjects = [
  [
    'Anatomy and Physiology',
    'Sketch a pathway from memory. Label each step, then check your diagram against your course material.',
  ],
  [
    'Theoretical Foundations of Nursing',
    'Choose a theory from class. Explain its main idea in your own words and write one question about its use.',
  ],
  [
    'Fundamentals of Nursing',
    'Choose a skill from your lab guide. List the steps you want your instructor to demonstrate again.',
  ],
  [
    'Biochemistry',
    'Choose a process from your lecture. Draw its inputs and outputs and mark one detail to verify.',
  ],
  [
    'Health Assessment',
    'Choose a topic from your assessment guide. Write three questions to discuss in skills lab.',
  ],
  [
    'Microbiology and Parasitology',
    'Choose two terms from class. Compare their definitions using your assigned reading.',
  ],
];
