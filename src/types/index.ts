export interface TopicDetail {
  id: string;
  title: string;
  duration: string;
  summary: string;
  keyTakeaways: string[];
  handsOnLab?: string;
}

export interface CourseModule {
  id: string;
  moduleNumber: number;
  partLabel?: string;
  sectionGroup?: string;
  title: string;
  duration: string;
  topicsCount: number;
  description: string;
  topics: TopicDetail[];
  projectHeadline?: string;
}

export interface CompositionSplitItem {
  label: string;
  percentage: number;
  accent?: 'primary' | 'secondary';
}

export interface CourseProject {
  id: string;
  number: string;
  title: string;
  description: string;
  techStack: string[];
}

export interface Course {
  id: string;
  slug: 'data-analyst' | 'data-scientist' | 'snowflake';
  title: string;
  subtitle?: string;
  tagline: string;
  badge: string;
  duration: string;
  level: string;
  colorScheme: {
    primary: string;
    secondary: string;
    gradient: string;
    border: string;
    bgGlow: string;
    chipBg: string;
    chipText: string;
  };
  compositionSplit?: CompositionSplitItem[];
  tools: string[];
  overview: string;
  careerRoles: string[];
  prerequisites: string;
  modules: CourseModule[];
  projects?: CourseProject[];
  programHighlights?: string[];
  learningOutcomes?: string;
}

export interface LeadApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  courseSelected: string;
  experienceLevel: string;
  preferredBatch: string;
  message?: string;
  submittedAt: string;
}
