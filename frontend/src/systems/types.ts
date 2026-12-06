// The full definition every system provides. One definition drives the environment page
// (sections A–S), all five diagrams, the 13-slide deck and the database schema.

export type AiImplementation = 'trained' | 'rules' | 'simulated' | 'llm-optional';

export interface Stakeholder { role: string; duties: string[] }

export interface Requirement { id: string; text: string; ai?: boolean }
export interface Nfr { category: string; text: string }

export interface AiModule {
  name: string;
  technique: string;
  problem: string;          // which pain point it answers
  howItWorks: string;
  inputs: string[];
  output: string;
  implementation: AiImplementation;
  implementationNote: string; // what exactly runs on this platform
  humanReview?: string;       // required for high-impact decisions
}

// ---- Use-case diagram ----
export interface UcActor { id: string; name: string; side: 'left' | 'right'; system?: boolean }
export interface UseCase { id: string; name: string; ai?: boolean; actors: string[] }
export interface UcRelation { from: string; to: string; kind: 'include' | 'extend' }

// ---- DFDs ----
export interface DfdEntity { id: string; name: string }
export interface DfdFlow { from: string; to: string; label: string }
export interface DfdProcess { id: string; name: string; ai?: boolean }
export interface DfdStore { id: string; name: string }

// ---- ERD ----
export type KeyKind = 'PK' | 'FK' | 'PK,FK';
export interface ErdAttr { name: string; type: string; key?: KeyKind; ref?: string; ai?: boolean; nullable?: boolean }
export interface ErdEntity { name: string; attrs: ErdAttr[] }
/** `parent` is the "one" side; `child` holds the FK. card: 1:1 or 1:N (optional child = 0..). */
export interface ErdRelation { parent: string; child: string; card: '1:1' | '1:N'; label: string; optional?: boolean; via: string }

export interface Mockup { title: string; role: string; lines: string[]; highlight?: string }
export interface TechItem { layer: string; items: string[] }
export interface GanttTask { name: string; start: number; end: number; deliverable: string }

export interface SystemDefinition {
  num: string;
  overview: string[];               // A
  problems: string[];               // B
  objectives: string[];             // C
  stakeholders: Stakeholder[];      // D
  scope: { inScope: string[]; outOfScope: string[] }; // E
  functional: Requirement[];        // F
  nonFunctional: Nfr[];             // G
  aiModules: [AiModule, AiModule, AiModule, AiModule]; // H
  useCase: { actors: UcActor[]; cases: UseCase[]; relations: UcRelation[] }; // I
  dfd0: { entities: DfdEntity[]; flows: DfdFlow[] };  // J (process id is "0")
  dfd1: { processes: DfdProcess[]; stores: DfdStore[]; flows: DfdFlow[] }; // K
  erd: { entities: ErdEntity[]; relations: ErdRelation[] }; // L
  architecture: { presentation: string[]; application: string[]; ai: string[]; data: string[]; external: string[] }; // M
  mockups: Mockup[];                // N
  feasibility: { technical: string; economic: string; operational: string; schedule: string }; // P
  techStack: TechItem[];            // Q
  timeline: GanttTask[];            // R
  conclusion: { summary: string[]; benefits: string[]; future: string[] }; // S
  speakerNotes: string[];           // 13, one per slide
}
