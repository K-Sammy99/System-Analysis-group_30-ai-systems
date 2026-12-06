// Summary registry of the 21 Group 30 systems.
// Source: "System Analysis & Design GROUP 30" blueprints (Systems 01-20).
// System 21 is authored new for this platform (see documentation/ARCHITECTURE.md).
// Full per-system definitions (requirements, diagrams, decks) live in src/systems/sNN-*/.

export type Category =
  | 'Commerce'
  | 'Health'
  | 'Agriculture & Food'
  | 'Education'
  | 'Finance & Insurance'
  | 'Mobility & Infrastructure'
  | 'Industry & Construction'
  | 'Business & Legal'
  | 'Hospitality & Lifestyle';

export type AiTech =
  | 'Computer Vision'
  | 'NLP'
  | 'LLM Assistant'
  | 'Forecasting'
  | 'Classification'
  | 'Recommendation'
  | 'Optimisation'
  | 'Anomaly Detection'
  | 'OCR'
  | 'Speech';

export interface SystemSummary {
  num: string;
  slug: string;
  name: string;
  short: string;
  tagline: string;
  problem: string;
  category: Category;
  accent: string;
  icon: string;
  imageFolder: string;
  roles: [string, string, string];
  ai: [string, string, string, string];
  tech: AiTech[];
  featured?: boolean;
}

// Option 1: Group 30's original project proposal (the uploaded PDF). It is listed first everywhere,
// labelled "Option 1" rather than given a system number; the 21 systems follow it.
export const MARKETPLACE: SystemSummary = {
    num: '00', slug: 'marketplace', name: 'AI-Powered Online Marketplace', short: 'Online Marketplace',
    tagline: 'Customers shop, sellers manage their business, and AI provides smart recommendations, instant support and sales insights.',
    problem: 'Customers struggle to find products, support stops after hours, sellers cannot see demand, and fake reviews go unnoticed.',
    category: 'Commerce', accent: '#6c63ff', icon: 'cart', imageFolder: 'marketplace',
    roles: ['Customer', 'Seller', 'Administrator'],
    ai: ['Product Recommendation Engine', 'AI Chatbot Assistant', 'Review Sentiment Analysis', 'Sales Forecasting'],
    tech: ['Recommendation', 'LLM Assistant', 'NLP', 'Forecasting'],
};

export const SYSTEMS: SystemSummary[] = [
  {
    num: '01', slug: 'hospital', name: 'Smart Hospital & Clinic Management System', short: 'Smart Hospital',
    tagline: 'AI-assisted triage, appointment optimisation and pharmacy forecasting.',
    problem: 'Manual triage, frequent no-shows and sudden drug stockouts delay care for urgent patients.',
    category: 'Health', accent: '#ef4f6b', icon: 'hospital', imageFolder: 'hospital',
    roles: ['Patient', 'Doctor / Nurse', 'Pharmacist / Admin'],
    ai: ['Symptom Triage Chatbot', 'No-Show Predictor', 'Drug Demand Forecaster', 'Lab Report Summariser'],
    tech: ['NLP', 'Classification', 'Forecasting', 'LLM Assistant'], featured: true,
  },
  {
    num: '02', slug: 'agriculture', name: 'Precision Agriculture & Farm Advisory System', short: 'Precision Agriculture',
    tagline: 'Crop disease diagnosis from photos, smart irrigation and yield forecasting.',
    problem: 'Smallholders lose up to 35% of harvests to late-detected disease and unpredictable rainfall.',
    category: 'Agriculture & Food', accent: '#5bbf5a', icon: 'sprout', imageFolder: 'agriculture',
    roles: ['Farmer', 'Agronomist', 'Produce Buyer / Admin'],
    ai: ['Crop Disease Vision Scanner', 'Smart Irrigation Advisor', 'Yield & Harvest Forecaster', 'Local Language Voice Bot'],
    tech: ['Computer Vision', 'Forecasting', 'Speech', 'LLM Assistant'], featured: true,
  },
  {
    num: '03', slug: 'logistics', name: 'Intelligent Fleet & Logistics Management System', short: 'Fleet & Logistics',
    tagline: 'Dynamic route optimisation, predictive maintenance and ETA forecasting.',
    problem: 'Static routes waste fuel, breakdowns strand cargo and customers get vague delivery windows.',
    category: 'Mobility & Infrastructure', accent: '#f2a03d', icon: 'truck', imageFolder: 'logistics',
    roles: ['Dispatcher', 'Driver', 'Customer / Fleet Manager'],
    ai: ['Dynamic Route Optimiser', 'Predictive Maintenance Engine', 'ETA Prediction Model', 'Driver Fatigue & Safety Scorer'],
    tech: ['Optimisation', 'Anomaly Detection', 'Forecasting'],
  },
  {
    num: '04', slug: 'elearning', name: 'Adaptive E-Learning & Student Success Platform', short: 'Adaptive E-Learning',
    tagline: 'Personalised quiz difficulty, a 24/7 course tutor and early dropout prevention.',
    problem: 'Static materials fail struggling students, who often drop out before advisors notice.',
    category: 'Education', accent: '#7b6cf6', icon: 'graduation', imageFolder: 'elearning',
    roles: ['Student', 'Lecturer', 'Advisor / Admin'],
    ai: ['Adaptive Quiz Engine', '24/7 RAG Course Tutor', 'Dropout Risk Early-Warning', 'Automated Short-Answer Grader'],
    tech: ['Recommendation', 'LLM Assistant', 'Classification', 'NLP'],
  },
  {
    num: '05', slug: 'microfinance', name: 'Microfinance & Alternative Credit Scoring System', short: 'Microfinance',
    tagline: 'Mobile-money cash-flow underwriting, document fraud checks and default prediction.',
    problem: 'Informal traders without collateral are rejected unfairly while forged statements cause fraud losses.',
    category: 'Finance & Insurance', accent: '#2fb8a6', icon: 'coins', imageFolder: 'microfinance',
    roles: ['Loan Applicant', 'Credit Officer', 'Risk Manager / Admin'],
    ai: ['Alternative Credit Scorer', 'Document Fraud Detector', 'Default Risk & Limit Optimiser', 'Plain-Language Loan Advisor'],
    tech: ['Classification', 'Computer Vision', 'Forecasting', 'LLM Assistant'], featured: true,
  },
  {
    num: '06', slug: 'restaurant', name: 'Smart Restaurant & Cloud Kitchen Management System', short: 'Smart Restaurant',
    tagline: 'Ingredient prep forecasting, kitchen queue sequencing and waste reduction.',
    problem: 'Kitchens lose 15–20% of inventory to over-prepping while rush-hour tickets finish out of sync.',
    category: 'Agriculture & Food', accent: '#ff7a45', icon: 'chef', imageFolder: 'restaurant',
    roles: ['Diner', 'Chef / Kitchen Staff', 'Restaurant Manager'],
    ai: ['Ingredient Prep Forecaster', 'Smart Kitchen Queue Sequencer', 'Dynamic Menu Recommender', 'Food Waste Root-Cause Analyser'],
    tech: ['Forecasting', 'Optimisation', 'Recommendation', 'Anomaly Detection'],
  },
  {
    num: '07', slug: 'recruitment', name: 'AI-Driven Human Resources & Recruitment Portal', short: 'HR & Recruitment',
    tagline: 'Semantic CV ranking, structured AI screening and attrition prediction.',
    problem: 'Recruiters drown in CVs, keyword filters reject strong candidates and burnout is noticed too late.',
    category: 'Business & Legal', accent: '#4d8df7', icon: 'users', imageFolder: 'recruitment',
    roles: ['Job Seeker', 'Recruiter / Hiring Manager', 'HR Director / Admin'],
    ai: ['Semantic CV Matcher', 'AI Screening Assistant', 'Attrition Risk Predictor', 'Bias-Free JD Optimiser'],
    tech: ['NLP', 'LLM Assistant', 'Classification'],
  },
  {
    num: '08', slug: 'real-estate', name: 'Smart Real Estate & Property Valuation System', short: 'Smart Real Estate',
    tagline: 'Automated valuation, listing photo verification and natural-language search.',
    problem: 'Renters face arbitrary prices, duplicate listings and filters that ignore real-life needs.',
    category: 'Business & Legal', accent: '#c78bf2', icon: 'house', imageFolder: 'real-estate',
    roles: ['Tenant / Buyer', 'Landlord / Agent', 'Valuer / Admin'],
    ai: ['Automated Valuation Model', 'Listing Photo Vision Verifier', 'Natural Language Property Search', 'Tenant Affordability Screener'],
    tech: ['Forecasting', 'Computer Vision', 'NLP', 'Classification'],
  },
  {
    num: '09', slug: 'manufacturing', name: 'Predictive Manufacturing & Quality Control System', short: 'Predictive Manufacturing',
    tagline: 'Conveyor defect detection, motor anomaly alerts and OEE scheduling.',
    problem: 'Manual inspection misses defects and unplanned breakdowns halt whole shifts.',
    category: 'Industry & Construction', accent: '#8a9bb0', icon: 'factory', imageFolder: 'manufacturing',
    roles: ['Machine Operator', 'QA Inspector', 'Plant Manager'],
    ai: ['Computer Vision Defect Detector', 'Equipment Anomaly Detector', 'Production Schedule Optimiser', 'Root-Cause Correlation Engine'],
    tech: ['Computer Vision', 'Anomaly Detection', 'Optimisation', 'Classification'],
  },
  {
    num: '10', slug: 'hotel', name: 'Intelligent Hotel & Hospitality Management System', short: 'Hotel & Hospitality',
    tagline: 'Dynamic room pricing, a multilingual concierge and smart housekeeping.',
    problem: 'Fixed rates leave rooms empty or underpriced and front desks drown in repetitive requests.',
    category: 'Hospitality & Lifestyle', accent: '#e0b44a', icon: 'hotel', imageFolder: 'hotel',
    roles: ['Guest', 'Receptionist / Housekeeping', 'Hotel Manager'],
    ai: ['Dynamic Room Pricing Engine', 'Multilingual AI Concierge', 'Smart Housekeeping Router', 'Guest Review Sentiment Analyser'],
    tech: ['Optimisation', 'LLM Assistant', 'NLP'],
  },
  {
    num: '11', slug: 'energy', name: 'Smart Energy & Utility Grid Management System', short: 'Smart Energy Grid',
    tagline: 'Power theft detection, peak load forecasting and consumer bill alerts.',
    problem: 'Meter bypass costs utilities millions while evening peaks trip neighbourhood transformers.',
    category: 'Mobility & Infrastructure', accent: '#f5d142', icon: 'zap', imageFolder: 'energy',
    roles: ['Household Consumer', 'Grid Engineer', 'Utility Admin'],
    ai: ['Non-Technical Loss (Theft) Detector', 'Grid Load Forecaster', 'Consumer Bill Predictor', 'Outage Root-Cause Locator'],
    tech: ['Anomaly Detection', 'Forecasting', 'Optimisation'], featured: true,
  },
  {
    num: '12', slug: 'legal', name: 'AI-Powered Legal & Contract Management System', short: 'Legal & Contracts',
    tagline: 'Clause risk scoring, plain-language summaries and deadline tracking.',
    problem: 'Businesses sign contracts with hidden auto-renewals and miss costly compliance deadlines.',
    category: 'Business & Legal', accent: '#9aa5ff', icon: 'scale', imageFolder: 'legal',
    roles: ['Business User / Client', 'Lawyer / Paralegal', 'Compliance Officer'],
    ai: ['Contract Risk Highlighter', 'Plain-Language Summariser', 'Precedent & Clause Searcher', 'Obligation & Deadline Extractor'],
    tech: ['NLP', 'LLM Assistant', 'Classification'],
  },
  {
    num: '13', slug: 'waste', name: 'Smart Waste Management & Recycling System', short: 'Smart Waste',
    tagline: 'Fill-level route optimisation, vision sorting and illegal dumping alerts.',
    problem: 'Trucks visit half-empty bins while overflowing bins and roadside dumping go unreported.',
    category: 'Mobility & Infrastructure', accent: '#3fbf7f', icon: 'recycle', imageFolder: 'waste',
    roles: ['Citizen', 'Truck Driver', 'Plant Operator / Admin'],
    ai: ['Fill-Level & Route Optimiser', 'Recycling Vision Sorter', 'Illegal Dumping Detector', 'Citizen Recycling Guide'],
    tech: ['Optimisation', 'Computer Vision', 'Forecasting'],
  },
  {
    num: '14', slug: 'insurance', name: 'Automated Insurance Claims & Underwriting System', short: 'Insurance Claims',
    tagline: 'Visual damage estimation, claim fraud scoring and instant micro-payouts.',
    problem: 'Motor claims take weeks to settle while staged accidents push up premiums for honest drivers.',
    category: 'Finance & Insurance', accent: '#5fa8ff', icon: 'shield', imageFolder: 'insurance',
    roles: ['Policyholder', 'Claims Adjuster', 'Fraud Investigator / Admin'],
    ai: ['Visual Damage Estimator', 'Claim Fraud Scorer', 'Instant Micro-Claim Approver', 'Personalised Policy Pricer'],
    tech: ['Computer Vision', 'Anomaly Detection', 'Classification'],
  },
  {
    num: '15', slug: 'events', name: 'Smart Event & Ticketing Management System', short: 'Events & Ticketing',
    tagline: 'Turnout forecasting, anti-scalper bot detection and gate queue optimisation.',
    problem: 'Bots buy out tickets in seconds and main gates jam while side gates sit empty.',
    category: 'Hospitality & Lifestyle', accent: '#f25f9c', icon: 'ticket', imageFolder: 'events',
    roles: ['Attendee', 'Event Organiser', 'Gate Security / Admin'],
    ai: ['Ticket Sales & Crowd Forecaster', 'Scalper & Bot Detector', 'Personalised Event Recommender', 'Gate Queue Flow Optimiser'],
    tech: ['Forecasting', 'Anomaly Detection', 'Recommendation', 'Optimisation'],
  },
  {
    num: '16', slug: 'pharmacy', name: 'Smart Pharmacy & Prescription Verification System', short: 'Smart Pharmacy',
    tagline: 'Handwritten prescription OCR, drug-interaction alerts and expiry reordering.',
    problem: 'Illegible prescriptions and unchecked interactions cause dangerous dispensing errors.',
    category: 'Health', accent: '#36c2d9', icon: 'pill', imageFolder: 'pharmacy',
    roles: ['Patient', 'Pharmacist', 'Pharmacy Admin'],
    ai: ['Handwritten Prescription OCR', 'Drug-Interaction & Allergy Checker', 'Generic Alternative Recommender', 'Expiry & Reorder Forecaster'],
    tech: ['OCR', 'NLP', 'Recommendation', 'Forecasting'],
  },
  {
    num: '17', slug: 'fitness', name: 'AI-Powered Gym & Personal Fitness Coaching System', short: 'Gym & Fitness',
    tagline: 'Camera form correction, adaptive workout plans and churn prevention.',
    problem: 'Over half of new members quit within 3 months and poor form causes preventable injuries.',
    category: 'Health', accent: '#ff5a5a', icon: 'dumbbell', imageFolder: 'fitness',
    roles: ['Gym Member', 'Personal Trainer', 'Gym Manager'],
    ai: ['Computer Vision Form Checker', 'Adaptive Workout & Meal Planner', 'Member Churn Predictor', 'Peak-Hour Crowd Forecaster'],
    tech: ['Computer Vision', 'Recommendation', 'Classification', 'Forecasting'],
  },
  {
    num: '18', slug: 'construction', name: 'Smart Construction & Site Safety Monitoring System', short: 'Construction Safety',
    tagline: 'PPE compliance vision, material forecasting and project delay prediction.',
    problem: 'Workers enter active zones without PPE and material overruns inflate budgets by 15–25%.',
    category: 'Industry & Construction', accent: '#ffb020', icon: 'hardhat', imageFolder: 'construction',
    roles: ['Site Engineer', 'Safety Officer', 'Procurement / Contractor'],
    ai: ['PPE Compliance Vision Detector', 'Material Consumption Forecaster', 'Project Delay Predictor', 'Blueprint Clash Checker'],
    tech: ['Computer Vision', 'Forecasting', 'Anomaly Detection'],
  },
  {
    num: '19', slug: 'salon', name: 'Intelligent Salon, Spa & Barbershop Booking System', short: 'Salon & Barbershop',
    tagline: 'AI hairstyle preview, smart stylist matching and off-peak slot optimisation.',
    problem: 'Double-booked stylists, empty weekday mornings and clients unsure how a new style will look.',
    category: 'Hospitality & Lifestyle', accent: '#d47bea', icon: 'scissors', imageFolder: 'salon',
    roles: ['Client', 'Stylist / Barber', 'Salon Owner'],
    ai: ['AI Hairstyle & Colour Previewer', 'Smart Stylist Matcher & Scheduler', 'Dynamic Off-Peak Discount Engine', 'Rebooking & Product Forecaster'],
    tech: ['Computer Vision', 'Optimisation', 'Forecasting'],
  },
  {
    num: '20', slug: 'agribusiness', name: 'AI-Driven Cooperative & Agribusiness Supply Chain System', short: 'Agribusiness Supply Chain',
    tagline: 'Produce quality grading, fair farm-gate pricing and cold-chain routing.',
    problem: 'Farmers accept unfair middleman prices and up to 30% of perishables spoil in transit.',
    category: 'Agriculture & Food', accent: '#a3c94a', icon: 'wheat', imageFolder: 'agribusiness',
    roles: ['Smallholder Farmer', 'Cooperative Manager', 'Bulk Buyer / Transporter'],
    ai: ['Produce Quality Grading Vision', 'Dynamic Commodity Price Advisor', 'Buyer-Farmer Demand Matcher', 'Spoilage Risk & Cold-Chain Router'],
    tech: ['Computer Vision', 'Forecasting', 'Optimisation'],
  },
  {
    num: '21', slug: 'online-learning', name: 'AI-Powered Online Learning Management System', short: 'Online Learning (LMS)',
    tagline: 'Course creation, lessons, assignments, exams, AI tutoring and academic analytics.',
    problem: 'Departments run courses across scattered tools, so marking is slow and weak exam items go unnoticed.',
    category: 'Education', accent: '#22c3b5', icon: 'book', imageFolder: 'online-learning',
    roles: ['Student', 'Lecturer', 'Head of Department / Registrar'],
    ai: ['AI Course Builder', 'Lesson-Aware AI Tutor', 'Automatic Assessment', 'Academic Analytics & Grade Forecast'],
    tech: ['LLM Assistant', 'NLP', 'Classification', 'Forecasting'], featured: true,
  },
];

export const CATEGORIES: Category[] = [
  'Health', 'Agriculture & Food', 'Education', 'Finance & Insurance',
  'Mobility & Infrastructure', 'Industry & Construction', 'Business & Legal', 'Hospitality & Lifestyle',
];

/** Option 1 followed by the 21 systems: used for navigation, decks and switchers. */
export const ALL_SYSTEMS: SystemSummary[] = [MARKETPLACE, ...SYSTEMS];
export const isOption = (s: { num: string }) => s.num === '00';
/** "Option 1" or "System 07". */
export const systemLabel = (s: { num: string }) => (isOption(s) ? 'Option 1' : `System ${s.num}`);
/** "Option 1" or "07": the short code shown before a system's name. */
export const systemCode = (s: { num: string }) => (isOption(s) ? 'Option 1' : s.num);
export const findSystem = (num: string) => ALL_SYSTEMS.find((s) => s.num === num || s.slug === num || (num === 'option-1' && s.num === '00'));
