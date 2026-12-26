import type { DocId, TemplateOption, WordExportSettings } from '../types';

/** 5 purpose-built German & European engineering CV templates (each supports both German & English) */
export const CV_TEMPLATES: TemplateOption[] = [
  {
    id: 'de-standard',
    name: 'German Standard Lebenslauf',
    origin: 'Traditional DIN · Tabular',
    idealFor: 'Mittelstand & Large Industry',
    description:
      'Classic German corporate format with tabular date column, optional photo frame, subtle horizontal rules, and clean Arial hierarchy.',
    accent: '#1F3556',
    soft: '#EEF2F7',
    font: 'Arial',
    leading: 1.36,
    headerStyle: 'din5008',
    layoutMode: 'de-standard',
  },
  {
    id: 'modern-eu',
    name: 'Modern European CV',
    origin: '2-Col Balanced · Soft Rail',
    idealFor: 'Multinational Companies',
    description:
      'Contemporary European layout pairing a tinted left column (photo, contact, skills, languages) with a wide experience column.',
    accent: '#1B5E63',
    soft: '#EDF6F6',
    font: 'Calibri',
    leading: 1.35,
    headerStyle: 'split',
    layoutMode: 'modern-eu',
  },
  {
    id: 'ats-eng',
    name: 'ATS-Optimized Engineering',
    origin: '1-Col Pure Parser',
    idealFor: 'Workday · Taleo · Personio',
    description:
      'Strict single-column layout without tables, graphics, or text boxes. Maximizes ATS parsing accuracy and engineering keyword density.',
    accent: '#1E293B',
    soft: '#F1F4F8',
    font: 'Calibri',
    leading: 1.34,
    headerStyle: 'jake',
    layoutMode: 'ats-eng',
  },
  {
    id: 'tech-eng',
    name: 'Technical Engineering Resume',
    origin: 'R&D · Competency Matrix',
    idealFor: 'Polymer, Testing & Manufacturing',
    description:
      'Highlights polymer engineering, plastics, elastomers, composites, ISO standards, laboratory testing, ANSYS FEA, CAD, and manufacturing upfront.',
    accent: '#7D1527',
    soft: '#F8EEF0',
    font: 'Segoe UI',
    leading: 1.34,
    headerStyle: 'topbar',
    layoutMode: 'tech-eng',
  },
  {
    id: 'exec-modern',
    name: 'Modern Executive Resume',
    origin: 'Minimal Editorial · Serif',
    idealFor: 'Senior & Leadership Engineering',
    description:
      'Refined editorial layout with serif display typography, generous breathing room, framed executive profile, and clean 2-column competencies.',
    accent: '#182438',
    soft: '#EFF2F6',
    font: 'Georgia',
    leading: 1.38,
    headerStyle: 'executive',
    layoutMode: 'exec-modern',
  },
];

/** 10 researched Cover Letter / Anschreiben templates */
export const LETTER_TEMPLATES: TemplateOption[] = [
  { id: 'cl-din5008', name: 'DIN 5008 Form B', origin: 'German Standard', accent: '#7D1527', soft: '#F8EEF0', font: 'Arial', leading: 1.5, headerStyle: 'din5008' },
  { id: 'cl-harvard', name: 'Harvard Block Letter', origin: 'Harvard MCS', accent: '#1E293B', soft: '#F1F4F8', font: 'Georgia', leading: 1.52, headerStyle: 'harvard' },
  { id: 'cl-jake', name: "Jake's Matching Letter", origin: 'Overleaf / Engineering', accent: '#1F3556', soft: '#EEF2F7', font: 'Calibri', leading: 1.48, headerStyle: 'jake' },
  { id: 'cl-crimson', name: 'Crimson Editorial', origin: 'Modern Executive', accent: '#9B1C31', soft: '#FAF0F2', font: 'Cambria', leading: 1.52, headerStyle: 'topbar' },
  { id: 'cl-executive', name: 'Corporate Executive', origin: 'Consulting Formal', accent: '#182438', soft: '#EFF2F6', font: 'Georgia', leading: 1.54, headerStyle: 'executive' },
  { id: 'cl-minimal', name: 'Minimal Formal', origin: 'Nordic Clean', accent: '#475569', soft: '#F4F6F8', font: 'Aptos', leading: 1.5, headerStyle: 'minimal' },
  { id: 'cl-europass', name: 'European Standard', origin: 'EU Career Portal', accent: '#1D4ED8', soft: '#EFF4FD', font: 'Arial', leading: 1.48, headerStyle: 'split' },
  { id: 'cl-swiss', name: 'Swiss Clean', origin: 'DACH Business', accent: '#1B5E63', soft: '#EDF6F6', font: 'Arial', leading: 1.48, headerStyle: 'classic' },
  { id: 'cl-oxford', name: 'Classic Oxford', origin: 'Academic / R&D', accent: '#5A1D2C', soft: '#F7EFF1', font: 'Cambria', leading: 1.54, headerStyle: 'editorial' },
  { id: 'cl-modern', name: 'Modern Business', origin: 'Clean Sans', accent: '#334155', soft: '#F3F5F7', font: 'Calibri Light', leading: 1.48, headerStyle: 'topbar' },
];

export function getTemplatesForDoc(docId: DocId): TemplateOption[] {
  return docId.endsWith('CV') ? CV_TEMPLATES : LETTER_TEMPLATES;
}

export const DEFAULT_WORD_SETTINGS: WordExportSettings = {
  font: 'Calibri',
  sizePt: 10,
  pageSize: 'A4',
  margins: 'normal',
  lineSpacing: 300,
  accentHex: '1F3556',
  textAlign: 'left',
  signatureMode: 'drawn',
  signatureSize: 'md',
  showCvSignature: true,
  photoShape: 'rectangle',
  photoMirror: false,
  photoSize: 'md',
  showPhoto: true,
};

export const WORD_HEADING_COLORS = [
  { label: 'Navy', hex: '1F3556' },
  { label: 'Deep Teal', hex: '1B5E63' },
  { label: 'Slate Charcoal', hex: '1E293B' },
  { label: 'Crimson', hex: '7D1527' },
  { label: 'Executive Dark', hex: '182438' },
  { label: 'Royal Blue', hex: '1D4ED8' },
  { label: 'Emerald', hex: '1F6B56' },
  { label: 'Plum Wine', hex: '5A1D2C' },
];

export const PROFILE_KEYWORDS = [
  'PA6', 'EPDM', 'TPU', 'PC', 'PVC', 'CFRP', 'polymer', 'elastomer', 'composite',
  'polycarbonate', 'self-healing', 'ISO 527', 'ISO 604', '4-point bending',
  'DSC', 'TGA', 'DMA', 'rheology', 'cryogenic', '77 K', 'LN2', 'LHe',
  'hydrogen', 'Type IV', 'CcH2', 'ANSYS', 'FEA', 'SolidWorks', 'CATIA',
  'AutoCAD', 'SAP MM', 'SWISSLOG', 'AutoStore', 'extrusion', 'dual-extrusion',
  'FDM', '3D modelling', 'quality assurance', 'switchgear', 'heat-shrink',
  'cold-shrink', 'thermal endurance', 'material substitution', 'project management',
  'CAD', 'production', 'material planning', 'logistics', 'warehouse',
  'additive manufacturing', 'permeation', 'team coordination', 'thermal cycling',
  'compression testing', 'cable accessories', 'dual-extruded',
  'Werkstoffsubstitution', 'Druckprüfung', 'Kabelgarnituren',
];

export const DOC_META: Record<
  DocId,
  {
    label: string;
    shortLabel: string;
    eyebrow: string;
    docxFilename: string;
    pdfFilename: string;
    subtitle: string;
    isCV: boolean;
    language: 'de' | 'en';
  }
> = {
  deCV: {
    label: 'German CV · Lebenslauf',
    shortLabel: 'German CV',
    eyebrow: 'Document 01 / DE',
    docxFilename: 'Lebenslauf.docx',
    pdfFilename: 'Lebenslauf.pdf',
    subtitle: '5 German & European engineering resume templates ready in German.',
    isCV: true,
    language: 'de',
  },
  deCL: {
    label: 'German cover letter · Anschreiben',
    shortLabel: 'German letter',
    eyebrow: 'Document 02 / DE',
    docxFilename: 'Anschreiben.docx',
    pdfFilename: 'Anschreiben.pdf',
    subtitle: 'Adaptable German engineering cover letter (320–350 words).',
    isCV: false,
    language: 'de',
  },
  enCV: {
    label: 'English CV · Resume',
    shortLabel: 'English CV',
    eyebrow: 'Document 03 / EN',
    docxFilename: 'English-CV.docx',
    pdfFilename: 'English-CV.pdf',
    subtitle: '5 German & European engineering resume templates ready in English.',
    isCV: true,
    language: 'en',
  },
  enCL: {
    label: 'English cover letter',
    shortLabel: 'English letter',
    eyebrow: 'Document 04 / EN',
    docxFilename: 'Cover-Letter.docx',
    pdfFilename: 'Cover-Letter.pdf',
    subtitle: 'Company-specific English engineering cover letter (320–350 words).',
    isCV: false,
    language: 'en',
  },
};
