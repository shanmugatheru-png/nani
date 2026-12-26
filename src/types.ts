export type PageId =
  | 'dashboard'
  | 'job'
  | 'profile'
  | 'deCV'
  | 'deCL'
  | 'enCV'
  | 'enCL'
  | 'tracker'
  | 'settings';

export type DocId = 'deCV' | 'deCL' | 'enCV' | 'enCL';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'groq'
  | 'cerebras'
  | 'deepseek'
  | 'mistral'
  | 'openrouter'
  | 'huggingface';

export interface ProviderStatus {
  id: AiProviderId;
  name: string;
  tier: string;
  envVar: string;
  configured: boolean;
  defaultModel: string;
  models: string[];
  description: string;
}

export type ApplicationStatus = 'Added' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export type TemplateHeaderStyle =
  | 'harvard'
  | 'jake'
  | 'din5008'
  | 'executive'
  | 'minimal'
  | 'topbar'
  | 'split'
  | 'classic'
  | 'editorial';

export type CvLayoutMode =
  | 'de-standard'
  | 'modern-eu'
  | 'ats-eng'
  | 'tech-eng'
  | 'exec-modern';

export interface TemplateOption {
  id: string;
  name: string;
  origin: string;
  idealFor?: string;
  description?: string;
  accent: string;
  soft: string;
  font: string;
  leading: number;
  headerStyle: TemplateHeaderStyle;
  layoutMode?: CvLayoutMode;
}

export interface JobData {
  url: string;
  company: string;
  role: string;
  location: string;
  phone: string;
  website: string;
  careerLink: string;
  description: string;
}

export interface ApplicationRow {
  id: string;
  date: string;
  company: string;
  role: string;
  location: string;
  phone: string;
  website: string;
  careerLink: string;
  status: ApplicationStatus;
  notes?: string;
}

export interface DocumentExportSettings {
  font:
    | 'Aptos'
    | 'Calibri'
    | 'Calibri Light'
    | 'Arial'
    | 'Helvetica'
    | 'Segoe UI'
    | 'Verdana'
    | 'Tahoma'
    | 'Cambria'
    | 'Georgia'
    | 'Garamond'
    | 'Times New Roman';
  sizePt: 9.5 | 10 | 10.5 | 11 | 11.5 | 12;
  pageSize: 'A4' | 'LETTER';
  margins: 'normal' | 'narrow' | 'wide';
  lineSpacing: 240 | 276 | 300 | 336 | 360 | 396 | 420;
  accentHex: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  signatureDataUrl?: string;
  signatureMode?: 'drawn' | 'image' | 'none';
  signatureSize?: 'sm' | 'md' | 'lg';
  showCvSignature?: boolean;
  photoDataUrl?: string;
  photoShape?: 'circle' | 'square' | 'rectangle' | 'oval';
  photoMirror?: boolean;
  photoSize?: 'sm' | 'md' | 'lg';
  showPhoto?: boolean;
}

export type WordExportSettings = DocumentExportSettings;

export interface KeywordPlacement {
  keyword: string;
  section: string;
  excerpt: string;
}

export interface ExperienceItem {
  id: string;
  employer: string;
  location: string;
  role: string;
  period: string;
  summary: string;
}

export interface MasterProfile {
  fullName: string;
  city: string;
  phone: string;
  email: string;
  linkedin: string;
  summary: string;
  education: Array<{
    degree: string;
    institution: string;
    period: string;
    details: string;
  }>;
  scaPositions: Array<{
    title: string;
    period: string;
    details: string;
  }>;
  engineeringExperience: ExperienceItem[];
  skills: string;
  languages: string;
  notes: string;
}

export interface AtsCheckResult {
  label: string;
  passed: boolean;
}
