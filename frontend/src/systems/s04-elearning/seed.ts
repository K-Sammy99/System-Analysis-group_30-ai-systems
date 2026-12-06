import type { AuditEntry } from '../../core/demoStore';
import type { Passage } from './ai';

// Fictional CS-204 Database Systems cohort.

export interface Student { id: string; name: string; attendance: number; activeDays: number; avgScore: number; trend: number; late: number }
export interface Submission { id: string; studentId: string; answer: string; aiMark?: number; finalMark?: number; status: 'Awaiting lecturer' | 'Confirmed' }
export interface Intervention { id: string; studentId: string; action: string; note: string; at: string }
export interface EduState {
  passages: Passage[]; students: Student[]; submissions: Submission[]; interventions: Intervention[];
  topicStats: Record<string, { correct: number; total: number }>; attempts: { at: string; theta: number; mastery: number; n: number }[]; audit: AuditEntry[];
}

export const seedEdu = (): EduState => ({
  passages: [
    { id: 'p1', slide: 3, title: 'Entities and attributes', text: 'An entity is a thing about which data is stored, such as STUDENT or COURSE. Attributes describe an entity. In Chen notation entities are rectangles and attributes are ovals.' },
    { id: 'p2', slide: 6, title: 'Primary and foreign keys', text: 'A primary key uniquely identifies each row. A foreign key is an attribute that refers to the primary key of another table and enforces referential integrity: you cannot reference a row that does not exist.' },
    { id: 'p3', slide: 9, title: 'First normal form', text: 'A table is in first normal form (1NF) when every attribute holds a single atomic value and there are no repeating groups.' },
    { id: 'p4', slide: 11, title: 'Second normal form', text: 'A table is in second normal form (2NF) when it is in 1NF and no non-key attribute depends on only part of a composite primary key. Removing these partial dependencies usually means splitting the table.' },
    { id: 'p5', slide: 14, title: 'Transitive dependency', text: 'A transitive dependency exists when A determines B and B determines C, so C depends on A only through B. For example student_id determines dept_id and dept_id determines dept_name.' },
    { id: 'p6', slide: 15, title: 'Third normal form', text: 'A table is in third normal form (3NF) when it is in 2NF and has no transitive dependencies: every non-key attribute depends on the key, the whole key and nothing but the key. Fix it by moving the dependent attributes into a new table.' },
    { id: 'p7', slide: 18, title: 'SQL joins', text: 'An INNER JOIN returns rows with matching values in both tables. A LEFT OUTER JOIN returns every row from the left table and matching rows from the right, filling NULL where there is no match.' },
    { id: 'p8', slide: 21, title: 'Grouping and HAVING', text: 'GROUP BY collects rows into groups so aggregate functions such as COUNT or AVG can be applied. WHERE filters rows before grouping; HAVING filters groups after aggregation.' },
    { id: 'p9', slide: 25, title: 'Transactions and ACID', text: 'A transaction is a unit of work that is atomic, consistent, isolated and durable (ACID). Isolation prevents problems such as dirty reads, where a transaction reads uncommitted changes of another.' },
    { id: 'p10', slide: 27, title: 'Indexes', text: 'An index is a data structure, often a B-tree, that speeds up searches on a column at the cost of extra storage and slower inserts and updates.' },
  ],
  students: [
    { id: 'S1', name: 'Kojo Antwi', attendance: 0.52, activeDays: 3, avgScore: 44, trend: -9, late: 4 },
    { id: 'S2', name: 'Abena Owusu', attendance: 0.93, activeDays: 18, avgScore: 78, trend: 4, late: 0 },
    { id: 'S3', name: 'Kwesi Darko', attendance: 0.71, activeDays: 6, avgScore: 55, trend: -6, late: 2 },
    { id: 'S4', name: 'Efua Mensah', attendance: 0.88, activeDays: 14, avgScore: 69, trend: 1, late: 1 },
    { id: 'S5', name: 'Yaw Boakye', attendance: 0.6, activeDays: 4, avgScore: 50, trend: -3, late: 3 },
    { id: 'S6', name: 'Akosua Frimpong', attendance: 0.97, activeDays: 22, avgScore: 85, trend: 6, late: 0 },
    { id: 'S7', name: 'Nana Agyei', attendance: 0.79, activeDays: 9, avgScore: 61, trend: -1, late: 1 },
    { id: 'S8', name: 'Esi Tetteh', attendance: 0.66, activeDays: 7, avgScore: 58, trend: -12, late: 2 },
  ],
  submissions: [
    { id: 'SB1', studentId: 'S2', answer: '2NF only removes partial dependencies on part of a composite primary key. A table can still have a transitive dependency where a non-key attribute like dept_name depends on dept_id, another non-key attribute. To reach 3NF we split it into a separate DEPARTMENT table.', status: 'Awaiting lecturer' },
    { id: 'SB2', studentId: 'S5', answer: 'Because 3NF is stricter than 2NF so it has more rules.', status: 'Awaiting lecturer' },
    { id: 'SB3', studentId: 'S7', answer: 'In 2NF there are no partial dependencies but there may be a transitive dependency between attributes, e.g. student id → dept id → dept name.', status: 'Awaiting lecturer' },
  ],
  interventions: [],
  topicStats: {
    'ER modelling': { correct: 162, total: 190 }, Keys: { correct: 148, total: 185 }, SQL: { correct: 121, total: 200 },
    'Normal forms': { correct: 88, total: 210 }, Transactions: { correct: 70, total: 140 },
  },
  attempts: [],
  audit: [{ at: new Date().toISOString(), actor: 'System', action: 'Demo data loaded (fictional CS-204 cohort)' }],
});
