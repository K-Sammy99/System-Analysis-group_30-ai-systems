import type { AuditEntry } from '../../core/demoStore';
import type { Engagement, Item } from './ai';

// Fictional department and course content (written for this project); all students invented.

export interface Lesson { id: string; title: string; paragraphs: { heading: string; text: string }[] }
export interface Student extends Engagement { id: string; name: string; course: string; coursework: number }
export interface Resource { id: string; lesson: string; kind: 'video' | 'pdf' | 'link'; title: string; url: string; minutes?: number; captions?: string; poster?: string; local?: boolean; by: string }
// Lesson resources. The Lesson 3 video is an original animation made for this platform (tools/video/);
// the worked example is Group 30's own Option 1 proposal; the reading link is Wikipedia's DFD article.
export const SEED_RESOURCES: Resource[] = [
  { id: 'R1', lesson: 'L3', kind: 'video', title: 'Balancing DFD levels (animated, 42 s, captions)', url: 'images/online-learning/lesson3-dfd-balancing.mp4', captions: 'images/online-learning/lesson3-dfd-balancing.vtt', poster: 'images/online-learning/lesson3-dfd-balancing-poster.webp', minutes: 1, by: 'Dr. Mensah' },
  { id: 'R2', lesson: 'L3', kind: 'pdf', title: 'Worked example: Group 30 marketplace DFDs (pages 7–8)', url: 'option1/Group30_System_Analysis_Project.pdf#page=7', by: 'Dr. Mensah' },
  { id: 'R3', lesson: 'L3', kind: 'link', title: 'Further reading: Data-flow diagram (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Data-flow_diagram', by: 'Dr. Mensah' },
  { id: 'R4', lesson: 'L2', kind: 'pdf', title: 'Worked example: functional and non-functional requirements (page 4)', url: 'option1/Group30_System_Analysis_Project.pdf#page=4', by: 'Dr. Mensah' },
];
export interface LmsState {
  resources?: Resource[]; opened?: string[];
  lessons: Lesson[]; done: string[]; items: Item[]; responses: (number | null)[][];
  myExam: { answers: (number | null)[]; submitted: boolean; score?: number } ;
  itemStatus: Record<string, 'Keep' | 'Retire' | 'Rekey'>;
  submissions: { id: string; who: string; text: string; decision?: string }[];
  students: Student[]; published: boolean; outline: string | null; released: boolean; audit: AuditEntry[];
}

export const SAMPLE_SYLLABUS = `CSC 205 Systems Analysis & Design — Course outline

Week 1: The systems development life cycle
- Phases of the SDLC
- Roles of the systems analyst
LO: Describe the phases of the systems development life cycle
LO: Compare waterfall and agile approaches

Week 2: Requirements engineering
- Fact-finding techniques
- Functional and non-functional requirements
LO: Identify stakeholders of an information system
LO: Prepare a requirements specification for a small business

Week 3: Process modelling
- Context diagrams
- Levelled data flow diagrams
LO: Draw a level-1 data flow diagram
LO: Evaluate whether a set of DFDs is balanced

Week 4: Data modelling
- Entities, attributes and keys
- Normalisation
LO: Design an entity relationship diagram for a case study
LO: Normalise a relation to third normal form`;

export const LESSONS: Lesson[] = [
  { id: 'L1', title: 'Lesson 1 · The systems development life cycle', paragraphs: [
    { heading: 'What the SDLC is', text: 'The systems development life cycle is a structured sequence of phases used to plan, analyse, design, build, test, deploy and maintain an information system. Each phase produces deliverables that the next phase depends on.' },
    { heading: 'Waterfall and agile', text: 'The waterfall model completes each phase before the next begins, which suits stable requirements. Agile methods deliver working software in short iterations and welcome changing requirements through regular feedback from users.' },
    { heading: 'The systems analyst', text: 'A systems analyst is a professional who studies business problems and designs information systems to solve them. The analyst acts as a bridge between users, managers and programmers.' },
  ] },
  { id: 'L2', title: 'Lesson 2 · Requirements engineering', paragraphs: [
    { heading: 'Stakeholders', text: 'A stakeholder is a person or group with an interest in the system, such as users, managers, customers or regulators. Missing a stakeholder often means missing requirements.' },
    { heading: 'Functional requirements', text: 'A functional requirement is a statement of what the system must do, for example “the system shall send an SMS when an order is ready”.' },
    { heading: 'Non-functional requirements', text: 'A non-functional requirement is a quality the system must have, such as performance, security, availability or usability. Good non-functional requirements are measurable, for example “pages load in under two seconds on 3G”.' },
    { heading: 'Fact-finding', text: 'Fact-finding techniques include interviews, questionnaires, observation and studying existing documents. Analysts combine several techniques because each one has blind spots.' },
  ] },
  { id: 'L3', title: 'Lesson 3 · Process modelling with DFDs', paragraphs: [
    { heading: 'Context diagram', text: 'A context diagram is a level-0 data flow diagram that shows the whole system as one process with its external entities and the data flows between them. It has no data stores.' },
    { heading: 'Data stores', text: 'A data store is a place where data is held at rest, such as a table or file. In a DFD, data must pass through a process to move between an external entity and a data store.' },
    { heading: 'Levelling and balancing', text: 'A level-1 DFD breaks the single process into sub-processes. The levels are balanced when every input and output of the parent process appears in the child diagram with the same external entities.' },
    { heading: 'Common errors', text: 'Common DFD errors are black holes, processes with inputs but no outputs, and miracles, processes with outputs but no inputs. Data flows directly between two data stores are also not allowed.' },
  ] },
];

export const ITEMS: Item[] = [
  { id: 'Q1', stem: 'Which phase follows analysis in the waterfall SDLC?', options: ['Design', 'Maintenance', 'Deployment', 'Testing'], key: 0 },
  { id: 'Q2', stem: 'A requirement that pages load in under two seconds is…', options: ['functional', 'non-functional', 'a stakeholder', 'a data store'], key: 1 },
  { id: 'Q3', stem: 'What does SDLC stand for?', options: ['Systems development life cycle', 'Software design logic chart', 'System data link control', 'Standard development life code'], key: 0 },
  { id: 'Q4', stem: 'A context diagram contains…', options: ['many data stores', 'one process and external entities', 'only entities', 'normalised tables'], key: 1 },
  { id: 'Q5', stem: 'A process with inputs but no outputs is called a…', options: ['miracle', 'black hole', 'grey hole', 'data store'], key: 1 },
  { id: 'Q6', stem: 'DFD levels are balanced when…', options: ['every process has a data store', 'child diagrams have more entities', 'parent inputs and outputs appear in the child', 'all flows are labelled in capitals'], key: 0 },
  { id: 'Q7', stem: 'Which fact-finding technique watches users at work?', options: ['Interview', 'Observation', 'Questionnaire', 'Normalisation'], key: 1 },
  { id: 'Q8', stem: 'Data may not flow directly between…', options: ['a process and a store', 'an entity and a process', 'two data stores', 'two processes'], key: 2 },
];

const makeResponses = () => {
  let s = 2105; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: 40 }, () => {
    const ability = r() * 2 - 1; // −1 … 1
    return ITEMS.map((it, j) => {
      if (j === 2) return r() < 0.98 ? 0 : 1;                                      // Q3: almost everyone right
      if (j === 5) { const pC = 0.35 + 0.45 * ability; return r() < pC ? 2 : r() < 0.6 ? 0 : 1; } // Q6: key wrongly set to A; strong students choose C
      const p = Math.min(0.95, Math.max(0.1, 0.55 + 0.4 * ability - [0, 0.1, 0, 0.05, 0.15, 0, 0.1, 0.2][j]));
      if (r() < p) return it.key;
      const wrong = it.options.map((_, o) => o).filter((o) => o !== it.key && !(j === 6 && o === 3));   // Q7: option D never chosen
      return wrong[Math.floor(r() * wrong.length)];
    });
  });
};

const NAMES = ['Abena Owusu', 'Kwame Asante', 'Efua Mensah', 'Yaw Boateng', 'Akosua Darko', 'Kojo Appiah', 'Ama Nyarko', 'Kofi Tetteh', 'Esi Quaye', 'Nana Agyei', 'Selorm Ahiable', 'Dzifa Kpodo', 'Naa Lamptey', 'Fiifi Sackey', 'Adwoa Frimpong', 'Kwesi Arthur', 'Yaa Konadu', 'Ekow Mends'];
const makeStudents = (): Student[] => {
  let s = 77; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const courses = ['CSC 205', 'CSC 207', 'CSC 211'];
  return Array.from({ length: 36 }, (_, i) => {
    const a = r() * 2 - 1;
    const assignment_avg = Math.round(Math.min(98, Math.max(20, 62 + 16 * a + (r() - 0.5) * 14)));
    const quiz_avg = Math.round(Math.min(98, Math.max(15, 58 + 18 * a + (r() - 0.5) * 16)));
    const attendance_pct = Math.round(Math.min(100, Math.max(30, 80 + 12 * a + (r() - 0.5) * 16)));
    const lessons_completed_pct = Math.round(Math.min(100, Math.max(5, 70 + 20 * a + (r() - 0.5) * 20)));
    const late_submissions = Math.max(0, Math.round(1.2 - 1.2 * a + (r() - 0.5) * 2));
    return { id: `ST${1001 + i}`, name: i < NAMES.length ? NAMES[i] : `Student ${1001 + i}`, course: courses[i % 3], assignment_avg, quiz_avg, attendance_pct, lessons_completed_pct, late_submissions, coursework: Math.round(0.6 * assignment_avg + 0.4 * quiz_avg) };
  });
};

export const seedLms = (): LmsState => {
  const students = makeStudents();
  students[0] = { ...students[0], name: 'Abena Owusu', course: 'CSC 205', assignment_avg: 66, quiz_avg: 61, attendance_pct: 84, lessons_completed_pct: 72, late_submissions: 1, coursework: 64 };
  return {
    lessons: LESSONS, done: ['L1'], items: ITEMS, responses: makeResponses(),
    myExam: { answers: ITEMS.map(() => null), submitted: false }, itemStatus: {},
    submissions: [
      { id: 'S1', who: 'Kwame Asante', text: 'Our case study is a pharmacy. The stakeholders are the pharmacist, the patients and the owner. Functional requirements include recording prescriptions and checking stock. Non-functional requirements include fast response and data privacy for patients.' },
      { id: 'S2', who: 'Efua Mensah', text: 'For the school canteen system, students order meals on their phones, cooks see a queue and the bursar sees daily sales. A key non-functional requirement is that ordering works on slow networks during the lunch rush.' },
      { id: 'S3', who: 'Yaw Boateng', text: 'Our case study is a pharmacy. The stakeholders are the pharmacist, the patients and the owner of the shop. Functional requirements include recording prescriptions and checking stock levels. Non-functional requirements include fast response and data privacy for the patients.' },
      { id: 'S4', who: 'Akosua Darko', text: 'The trotro station system tracks which buses are loading, how many seats are left and when each bus leaves. Drivers update seats by USSD and passengers check from their phones.' },
      { id: 'S5', who: 'Kojo Appiah', text: 'We studied a tailoring shop. Customers are measured once and their measurements are stored. The tailor sees deadlines for each order. Requirements were gathered by interviewing the owner and observing the shop for a day.' },
    ],
    students, published: false, outline: null, released: false,
    audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional department and students)' }],
  };
};
