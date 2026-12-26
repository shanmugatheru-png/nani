import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  WidthType,
  BorderStyle,
} from 'docx';
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type {
  ApplicationRow,
  AtsCheckResult,
  DocId,
  JobData,
  MasterProfile,
  WordExportSettings,
} from '../types';
import { DOC_META } from '../data/templates';

const HEADING_RX =
  /^(KURZPROFIL|FACHKENNTNISSE|BERUFSERFAHRUNG|AUSBILDUNG|SPRACHEN|PROFESSIONAL SUMMARY|PROFESSIONAL PROFILE|KNOWLEDGE\s*&\s*SKILLS|TECHNICAL SKILLS|PROFESSIONAL EXPERIENCE|EDUCATION|LANGUAGES|PROFILE|SKILLS|EXPERIENCE)$/i;

/** Smooth vector signature SVG path rendered when using drawn signature */
export const SIGNATURE_SVG_PATH =
  'M 6 38 C 14 14, 24 8, 22 24 C 20 38, 12 42, 26 30 C 34 22, 38 14, 39 28 C 40 36, 46 28, 52 24 C 55 22, 57 32, 62 30 C 66 28, 70 18, 73 26 C 76 34, 82 28, 86 24 C 91 20, 94 31, 100 28 C 106 25, 114 16, 118 26 C 122 36, 130 22, 138 25 C 146 28, 152 20, 160 25 C 166 29, 178 26, 198 22 M 24 41 C 68 38, 128 35, 194 31';

export function getSignatureDimensions(size?: 'sm' | 'md' | 'lg') {
  if (size === 'sm') return { pdfH: 26, pxH: 34, docxH: 30 };
  if (size === 'lg') return { pdfH: 48, pxH: 60, docxH: 52 };
  return { pdfH: 36, pxH: 44, docxH: 40 };
}

export function formatPlaceAndDate(city?: string, isGerman = true): string {
  const place = (city || 'Ingolstadt, Germany').split(',')[0].trim() || 'Ingolstadt';
  const now = new Date();
  const dateStr = isGerman
    ? now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return `${place}, ${dateStr}`;
}

export function splitPipeLine(line: string): { left: string; right: string; middle?: string } | null {
  if (!line.includes('|')) return null;
  if (line.includes('@') || /^linkedin:/i.test(line)) return null;
  const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 2) {
    return { left: parts[0], right: parts[1] };
  }
  if (parts.length === 3) {
    return { left: `${parts[0]}`, middle: parts[1], right: parts[2] };
  }
  return null;
}

export function splitSkillLabel(line: string): { label: string; value: string } | null {
  const m = line.match(/^([A-Za-zÄÖÜäöüß &/\-]{3,36}):\s+(.+)$/);
  if (!m) return null;
  if (/^(http|https|linkedin|email|e-mail|tel|phone|telefon)/i.test(m[1])) return null;
  return { label: m[1], value: m[2] };
}

export type CvLineKind =
  | 'blank'
  | 'name'
  | 'contact'
  | 'heading'
  | 'entryCompanyRow'
  | 'entryRole'
  | 'entryTitle'
  | 'entryOrg'
  | 'entryDate'
  | 'skill'
  | 'bullet'
  | 'body';

export interface StructuredCvEntry {
  company: string;
  date: string;
  role: string;
  bullets: string[];
}

export interface StructuredCvData {
  name: string;
  contactLines: string[];
  summaryHeading: string;
  summaryLines: string[];
  expHeading: string;
  experience: StructuredCvEntry[];
  eduHeading: string;
  education: StructuredCvEntry[];
  skillsHeading: string;
  skills: Array<{ label: string; value: string }>;
  langHeading: string;
  languages: string;
  extras: Array<{ heading: string; lines: string[] }>;
}

const DATE_LINE_RX =
  /^(present|heute|aktuell|current|\d{4}\s*[–-]\s*(?:\d{4}|present|heute)|(?:jan|feb|mar|mär|apr|may|mai|jun|jul|aug|sep|oct|okt|nov|dec|dez)[a-zäöü.]*\s+\d{4}|thesis|abschlussarbeit|masterarbeit|research|forschung|internship|praktikum)/i;

const EXP_HEADING_RX = /^(BERUFSERFAHRUNG|PROFESSIONAL EXPERIENCE|EXPERIENCE)$/i;
const EDU_HEADING_RX = /^(AUSBILDUNG|EDUCATION)$/i;
const EXP_OR_EDU_HEADING_RX =
  /^(BERUFSERFAHRUNG|AUSBILDUNG|PROFESSIONAL EXPERIENCE|EXPERIENCE|EDUCATION)$/i;
const SUMMARY_HEADING_RX = /^(KURZPROFIL|PROFESSIONAL SUMMARY|PROFESSIONAL PROFILE|PROFILE)$/i;
const LANG_HEADING_RX = /^(SPRACHEN|LANGUAGES)$/i;
const SKILLS_HEADING_RX =
  /^(FACHKENNTNISSE|KNOWLEDGE\s*&\s*SKILLS|TECHNICAL SKILLS|SKILLS)$/i;

export function getPhotoDimensions(size?: 'sm' | 'md' | 'lg', shape?: 'circle' | 'square' | 'rectangle' | 'oval') {
  const base = size === 'sm' ? 62 : size === 'lg' ? 98 : 78;
  if (shape === 'rectangle') return { w: base, h: Math.round(base * 1.24), radius: 6 };
  if (shape === 'oval') return { w: Math.round(base * 0.88), h: Math.round(base * 1.16), radius: 999 };
  if (shape === 'square') return { w: base, h: base, radius: 8 };
  return { w: base, h: base, radius: 999 };
}

export function classifyCvLines(rawLines: string[]): CvLineKind[] {
  const kinds: CvLineKind[] = [];
  let seenName = false;
  let section: 'header' | 'entry' | 'skills' | 'other' = 'header';
  let entryStep = 0; // 0 = expecting companyRow/title, 1 = expecting role/org, 2 = expecting date/bullets, 3 = in bullets

  for (const raw of rawLines) {
    const t = raw.trim();
    if (!t) {
      kinds.push('blank');
      if (section === 'entry') entryStep = 0;
      continue;
    }

    if (!seenName) {
      seenName = true;
      kinds.push('name');
      continue;
    }

    if (HEADING_RX.test(t)) {
      kinds.push('heading');
      if (EXP_OR_EDU_HEADING_RX.test(t)) {
        section = 'entry';
        entryStep = 0;
      } else if (SKILLS_HEADING_RX.test(t)) {
        section = 'skills';
      } else {
        section = 'other';
      }
      continue;
    }

    if (section === 'header' || t.includes('@') || /^linkedin:/i.test(t)) {
      kinds.push('contact');
      continue;
    }

    if (/^[-•▪●*]\s*/.test(t)) {
      kinds.push('bullet');
      if (section === 'entry') entryStep = 3;
      continue;
    }

    if (section === 'skills') {
      if (splitSkillLabel(t)) {
        kinds.push('skill');
        continue;
      }
      kinds.push('body');
      continue;
    }

    if (section === 'entry') {
      if (entryStep === 0 && splitPipeLine(t)) {
        kinds.push('entryCompanyRow');
        entryStep = 10; // next non-bullet line is role
        continue;
      }
      if (entryStep === 10) {
        kinds.push('entryRole');
        entryStep = 3;
        continue;
      }
      if (entryStep === 0) {
        kinds.push('entryTitle');
        entryStep = 1;
        continue;
      }
      if (entryStep === 1) {
        kinds.push('entryOrg');
        entryStep = 2;
        continue;
      }
      if (entryStep === 2 && (DATE_LINE_RX.test(t) || t.length <= 36)) {
        kinds.push('entryDate');
        entryStep = 3;
        continue;
      }
    }

    kinds.push('body');
  }

  return kinds;
}

export function parseStructuredCv(text: string): StructuredCvData {
  const lines = text.replace(/\r/g, '').split('\n');
  const kinds = classifyCvLines(lines);
  const data: StructuredCvData = {
    name: '',
    contactLines: [],
    summaryHeading: '',
    summaryLines: [],
    expHeading: '',
    experience: [],
    eduHeading: '',
    education: [],
    skillsHeading: '',
    skills: [],
    langHeading: '',
    languages: '',
    extras: [],
  };

  let cur: 'header' | 'summary' | 'exp' | 'edu' | 'skills' | 'lang' | 'extra' = 'header';
  let curEntry: StructuredCvEntry | null = null;
  let curExtra: { heading: string; lines: string[] } | null = null;

  const flushEntry = () => {
    if (!curEntry) return;
    if (cur === 'exp') data.experience.push(curEntry);
    else if (cur === 'edu') data.education.push(curEntry);
    curEntry = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    const k = kinds[i];
    if (k === 'blank') {
      if (cur === 'exp' || cur === 'edu') flushEntry();
      continue;
    }
    if (k === 'name') {
      data.name = t;
      continue;
    }
    if (k === 'heading') {
      flushEntry();
      if (SUMMARY_HEADING_RX.test(t)) {
        cur = 'summary';
        data.summaryHeading = t;
      } else if (EXP_HEADING_RX.test(t)) {
        cur = 'exp';
        data.expHeading = t;
      } else if (EDU_HEADING_RX.test(t)) {
        cur = 'edu';
        data.eduHeading = t;
      } else if (SKILLS_HEADING_RX.test(t)) {
        cur = 'skills';
        data.skillsHeading = t;
      } else if (LANG_HEADING_RX.test(t)) {
        cur = 'lang';
        data.langHeading = t;
      } else {
        cur = 'extra';
        curExtra = { heading: t, lines: [] };
        data.extras.push(curExtra);
      }
      continue;
    }
    if (k === 'contact') {
      data.contactLines.push(t);
      continue;
    }
    if (cur === 'summary') {
      data.summaryLines.push(t.replace(/^[-•▪●*]\s*/, ''));
      continue;
    }
    if (cur === 'exp' || cur === 'edu') {
      if (k === 'entryCompanyRow') {
        flushEntry();
        const piped = splitPipeLine(t);
        curEntry = {
          company: piped ? (piped.middle ? `${piped.left} · ${piped.middle}` : piped.left) : t,
          date: piped?.right || '',
          role: '',
          bullets: [],
        };
      } else if (k === 'entryRole' && curEntry) {
        curEntry.role = t;
      } else if (k === 'entryTitle') {
        flushEntry();
        curEntry = { company: '', date: '', role: t, bullets: [] };
      } else if (k === 'entryOrg' && curEntry) {
        curEntry.company = t;
      } else if (k === 'entryDate' && curEntry) {
        curEntry.date = t;
      } else if (k === 'bullet' && curEntry) {
        curEntry.bullets.push(t.replace(/^[-•▪●*]\s*/, ''));
      } else if (curEntry) {
        curEntry.bullets.push(t);
      }
      continue;
    }
    if (cur === 'skills') {
      const sk = splitSkillLabel(t);
      if (sk) data.skills.push(sk);
      else data.skills.push({ label: '', value: t });
      continue;
    }
    if (cur === 'lang') {
      data.languages = data.languages ? `${data.languages} · ${t}` : t;
      continue;
    }
    if (cur === 'extra' && curExtra) {
      curExtra.lines.push(t);
    }
  }
  flushEntry();
  return data;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (!match) return null;
  const type = match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
  const b64 = match[2];
  try {
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { bytes, type };
    }
    const buf = Buffer.from(b64, 'base64');
    return { bytes: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), type };
  } catch {
    return null;
  }
}

async function resolveImageAspect(dataUrl: string, bytes: Uint8Array, type: 'png' | 'jpg'): Promise<number> {
  // Parse PNG IHDR dimensions directly so it works in both browser and Node without DOM Image
  if (type === 'png' && bytes.length >= 24) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const w = view.getUint32(16);
    const h = view.getUint32(20);
    if (w > 0 && h > 0) return w / h;
  }
  if (typeof Image !== 'undefined') {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = dataUrl;
      });
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        return img.naturalWidth / img.naturalHeight;
      }
    } catch {
      // fall through
    }
  }
  return 3.4;
}

export interface StructuredCoverLetter {
  heading: string;
  recipientLabel: string;
  recipientCompany: string;
  recipientDept: string;
  recipientAddress: string;
  senderName: string;
  senderDesignation: string;
  senderEmail: string;
  senderPhone: string;
  senderAddress: string;
  dateText: string;
  subject: string;
  salutation: string;
  bodyParagraphs: string[];
  closing: string;
  signatureName: string;
}

export function parseCoverLetterParts(
  text: string,
  docId: DocId,
  job?: Partial<JobData>,
  profile?: Partial<MasterProfile>
): StructuredCoverLetter {
  const isGerman = docId === 'deCL';
  const heading = isGerman ? 'ANSCHREIBEN' : 'COVER LETTER';
  const recipientLabel = isGerman ? 'An:' : 'To:';
  const recipientCompany = job?.company?.trim() || (isGerman ? '[Unternehmen]' : '[Company Name]');
  const recipientDept = isGerman ? '[Abteilung / Ansprechpartner/in]' : '[Hiring Manager / Recruiting Team]';
  const recipientAddress = job?.location?.trim() || (isGerman ? '[Straße, PLZ Ort]' : '[City, Country]');

  const senderName = profile?.fullName?.trim() || 'Shanmuga Srinivas Theru';
  const senderDesignation = isGerman
    ? 'Material- und Produktionsingenieur'
    : 'Materials & Production Engineer';
  const senderEmail = profile?.email?.trim() || 'Shanmuga.theru@gmail.com';
  const senderPhone = profile?.phone?.trim() || '+49 176 75719808';
  const senderAddress = profile?.city?.trim() || 'Ingolstadt, Germany';

  const now = new Date();
  const dateText = isGerman
    ? now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const defaultRole = job?.role?.trim() || (isGerman ? '[Stellenbezeichnung]' : '[Job Title]');
  let subject = isGerman ? `Bewerbung als ${defaultRole}` : `Application for ${defaultRole}`;
  let salutation = isGerman ? 'Sehr geehrte Damen und Herren,' : 'Dear Hiring Manager,';
  let closing = isGerman ? 'Mit freundlichen Grüßen' : 'Sincerely,';
  let signatureName = senderName;

  const cleanedText = text
    .replace(/\r/g, '')
    .replace(/^\s*(ANSCHREIBEN|COVER\s+LETTER)\s*/i, '')
    .trim();

  // Extract and strip inline/single-line subject and salutation prefixes if the model put them together
  let working = cleanedText;
  const inlineSubject = working.match(/^(?:subject:|betreff:)?\s*((?:bewerbung als|application for)[^\n]+?)(?:\s+(?=(?:sehr geehrte|dear\s+|respected\s+))|\n|$)/i);
  if (inlineSubject) {
    subject = inlineSubject[1].trim();
    working = working.slice(inlineSubject[0].length).trim();
  }

  const inlineSalutation = working.match(/^((?:sehr geehrte[^,\n]*,|dear\s+[^,\n]+,|respected\s+[^,\n]+,))\s*/i);
  if (inlineSalutation) {
    salutation = inlineSalutation[1].trim();
    working = working.slice(inlineSalutation[0].length).trim();
  }

  const rawBlocks = working
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const bodyParagraphs: string[] = [];

  for (const block of rawBlocks) {
    let cleanLine = block.replace(/\n/g, ' ').trim();
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);

    // Strip any leftover leading heading/subject/salutation tokens inside the block
    cleanLine = cleanLine
      .replace(/^(ANSCHREIBEN|COVER\s+LETTER)\s+/i, '')
      .replace(/^(?:subject:|betreff:)?\s*(?:bewerbung als|application for)[^.\n]*?(?=\s+(?:sehr geehrte|dear\s+|respected\s+)|\s{2,}|$)/i, '')
      .trim();

    if (/^(ANSCHREIBEN|COVER\s+LETTER)$/i.test(cleanLine) || !cleanLine) {
      continue;
    }

    // Subject line
    if (/^(bewerbung als|application for|subject:|betreff:)/i.test(cleanLine)) {
      const m = cleanLine.match(/^((?:subject:|betreff:)?\s*(?:bewerbung als|application for).*?)(?:,\s*(?=dear|sehr)|$)/i);
      subject = (m ? m[1] : cleanLine).replace(/^(subject:|betreff:)\s*/i, '').trim();
      const remainder = cleanLine.slice((m ? m[1] : cleanLine).length).replace(/^[,\s]+/, '').trim();
      if (remainder) {
        const salMatch = remainder.match(/^((?:sehr geehrte|dear\s+|respected\s+)[^,]*,)\s*(.*)$/i);
        if (salMatch) {
          salutation = salMatch[1].trim();
          if (salMatch[2].trim()) bodyParagraphs.push(salMatch[2].trim());
        }
      }
      continue;
    }

    // Salutation line (with optional inline start of paragraph 1)
    if (/^(sehr geehrte|dear\s+|respected\s+)/i.test(cleanLine)) {
      const salMatch = cleanLine.match(/^((?:sehr geehrte|dear\s+|respected\s+)[^,]*,)\s*(.*)$/i);
      if (salMatch) {
        salutation = salMatch[1].trim();
        if (salMatch[2].trim()) bodyParagraphs.push(salMatch[2].trim());
        continue;
      }
      if (cleanLine.length < 90) {
        salutation = cleanLine;
        continue;
      }
    }

    // Closing + optional printed name on next line
    if (/^(mit freundlichen grüßen|sincerely|kind regards|best regards|yours sincerely|yours faithfully)/i.test(cleanLine)) {
      if (lines.length >= 2) {
        closing = lines[0];
        signatureName = lines.slice(1).join(' ');
      } else {
        closing = cleanLine;
      }
      continue;
    }

    // Skip standalone sender signature name at end
    if (
      cleanLine.toLowerCase() === senderName.toLowerCase() ||
      (bodyParagraphs.length >= 2 && cleanLine.split(' ').length <= 4 && !cleanLine.includes('.'))
    ) {
      signatureName = cleanLine;
      continue;
    }

    bodyParagraphs.push(cleanLine);
  }

  return {
    heading,
    recipientLabel,
    recipientCompany,
    recipientDept,
    recipientAddress,
    senderName,
    senderDesignation,
    senderEmail,
    senderPhone,
    senderAddress,
    dateText,
    subject,
    salutation,
    bodyParagraphs,
    closing,
    signatureName,
  };
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function runAtsCheck(
  docId: DocId,
  text: string,
  targetKeywords: string[] = []
): AtsCheckResult[] {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const isCV = docId.endsWith('CV');

  const baseChecks: AtsCheckResult[] = isCV
    ? [
        { label: 'Contact details present', passed: /(@|phone|telefon|e-mail|email|linkedin|\+49)/i.test(trimmed) },
        { label: 'Profile summary heading', passed: /(kurzprofil|professional profile|professional summary|profile)/i.test(trimmed) },
        { label: 'Experience section', passed: /(berufserfahrung|professional experience|experience)/i.test(trimmed) },
        { label: 'Education section', passed: /(ausbildung|education)/i.test(trimmed) },
        { label: 'Skills section', passed: /(fachkenntnisse|knowledge\s*&\s*skills|technical skills|skills)/i.test(trimmed) },
        { label: 'Languages section', passed: /(sprachen|languages)/i.test(trimmed) },
        { label: 'Clean single-column ATS layout (no markdown)', passed: !/(\*\*|##|```)/.test(trimmed) },
        { label: 'Readable text length (> 900 chars)', passed: trimmed.length > 900 },
      ]
    : (() => {
        const parsed = parseCoverLetterParts(trimmed, docId);
        const bodyCount = countWords(parsed.bodyParagraphs.join(' '));
        return [
          { label: 'No leftover bracket placeholders', passed: !/\[[^\]]{3,}\]/.test(trimmed) },
          { label: 'Willingness to relocate & languages', passed: /(relocat|umzugsbereit)/i.test(trimmed) && /(english|englisch|german|deutsch)/i.test(trimmed) },
          { label: 'Interview / meeting closing', passed: /(meeting|interview|gespräch|opportunity|projekte|projects)/i.test(trimmed) },
          {
            label: `Body word count (320–350 words, currently ${bodyCount})`,
            passed: bodyCount >= 320 && bodyCount <= 350,
          },
        ];
      })();

  if (targetKeywords.length > 0) {
    const matched = targetKeywords.filter((k) => lower.includes(k.toLowerCase())).length;
    baseChecks.push({
      label: `Job keywords woven in (${matched}/${targetKeywords.length} detected)`,
      passed: matched >= Math.max(1, Math.ceil(targetKeywords.length * 0.5)),
    });
  }

  return baseChecks;
}

function hexToRgbColor(hex: string) {
  const clean = hex.replace('#', '');
  const safe = /^[0-9a-f]{6}$/i.test(clean) ? clean : '1F3556';
  const r = parseInt(safe.slice(0, 2), 16) / 255;
  const g = parseInt(safe.slice(2, 4), 16) / 255;
  const b = parseInt(safe.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

/** Replace characters outside PDF WinAnsi encoding so PDF export never throws. */
function toWinAnsiSafe(input: string): string {
  return input
    .replace(/[•▪●◦]/g, '- ')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .replace(/₅/g, '5')
    .replace(/₆/g, '6')
    .replace(/₇/g, '7')
    .replace(/₈/g, '8')
    .replace(/₉/g, '9')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF€]/g, '');
}

function isSubhead(line: string): boolean {
  return (
    /^[A-Z0-9 &/().–-]{6,}$/.test(line) ||
    /^(SCA LOGISTICS|J\.M\. VOITH|KARLSRUHER|KARLSRUHE|TE CONNECTIVITY)/i.test(line)
  );
}

function wrapText(
  text: string,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  size: number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const result: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) result.push(line);
      line = word;
    }
  }
  if (line) result.push(line);
  return result.length ? result : [''];
}

function drawLineWithAlign(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  font: PDFFont,
  color: ReturnType<typeof rgb>,
  maxWidth: number,
  justifyOrAlign: boolean | 'left' | 'center' | 'right' | 'justify'
) {
  const safe = text.trim();
  if (!safe) return;
  const align =
    typeof justifyOrAlign === 'boolean'
      ? justifyOrAlign
        ? 'justify'
        : 'left'
      : justifyOrAlign;
  if (align === 'center') {
    const w = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: x + Math.max(0, (maxWidth - w) / 2), y, size, font, color });
    return;
  }
  if (align === 'right') {
    const w = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: x + Math.max(0, maxWidth - w), y, size, font, color });
    return;
  }
  if (align !== 'justify') {
    page.drawText(safe, { x, y, size, font, color });
    return;
  }
  const words = safe.split(/\s+/);
  if (words.length <= 1) {
    page.drawText(safe, { x, y, size, font, color });
    return;
  }
  const wordsWidth = words.reduce((acc, w) => acc + font.widthOfTextAtSize(w, size), 0);
  const gapCount = words.length - 1;
  const extraSpace = (maxWidth - wordsWidth) / gapCount;
  const naturalSpace = font.widthOfTextAtSize(' ', size);
  // Avoid stretched river lines when a line happens to be very short
  if (extraSpace <= naturalSpace * 0.7 || extraSpace > naturalSpace * 3.8) {
    page.drawText(safe, { x, y, size, font, color });
    return;
  }
  let cursorX = x;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    page.drawText(word, { x: cursorX, y, size, font, color });
    cursorX += font.widthOfTextAtSize(word, size) + extraSpace;
  }
}

function buildPdfAXmp(title: string, author: string): string {
  const nowIso = new Date().toISOString();
  const escXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:xmp="http://ns.adobe.com/xap/1.0/"
      xmlns:pdf="http://www.adobe.com/pdf/1.3/">
      <pdfaid:part>2</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
      <dc:format>application/pdf</dc:format>
      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escXml(title)}</rdf:li></rdf:Alt></dc:title>
      <dc:creator><rdf:Seq><rdf:li>${escXml(author)}</rdf:li></rdf:Seq></dc:creator>
      <xmp:CreatorTool>RoleCraft</xmp:CreatorTool>
      <xmp:CreateDate>${nowIso}</xmp:CreateDate>
      <xmp:ModifyDate>${nowIso}</xmp:ModifyDate>
      <pdf:Producer>RoleCraft PDF/A Export</pdf:Producer>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

export async function exportDocumentToPdfA(
  docId: DocId,
  text: string,
  settings: WordExportSettings,
  authorName = 'RoleCraft',
  job?: Partial<JobData>,
  profile?: Partial<MasterProfile>
): Promise<void> {
  const trimmed = text.trim();
  if (trimmed.length < 40) {
    throw new Error('Add or generate document text before downloading PDF/A.');
  }

  const meta = DOC_META[docId];
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(meta.label);
  pdfDoc.setAuthor(authorName);
  pdfDoc.setSubject(meta.isCV ? 'Curriculum Vitae' : 'Cover Letter');
  pdfDoc.setCreator('RoleCraft');
  pdfDoc.setProducer('RoleCraft PDF/A Export');
  pdfDoc.setCreationDate(new Date());
  pdfDoc.setModificationDate(new Date());

  // Attach PDF/A-2b XMP metadata
  const xmpBytes = new TextEncoder().encode(buildPdfAXmp(meta.label, authorName));
  const xmpStream = pdfDoc.context.stream(xmpBytes, {
    Type: 'Metadata',
    Subtype: 'XML',
    Length: xmpBytes.length,
  });
  const xmpRef = pdfDoc.context.register(xmpStream);
  pdfDoc.catalog.set(PDFName.of('Metadata'), xmpRef);
  pdfDoc.catalog.set(PDFName.of('ViewerPreferences'), pdfDoc.context.obj({ DisplayDocTitle: true }));
  pdfDoc.catalog.set(PDFName.of('Lang'), PDFString.of(meta.language === 'de' ? 'de-DE' : 'en-US'));

  const useSerif =
    settings.font === 'Georgia' ||
    settings.font === 'Cambria' ||
    settings.font === 'Garamond' ||
    settings.font === 'Times New Roman';
  const regularFont = await pdfDoc.embedFont(useSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(useSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);

  // Strict A4 by default (or US Letter if chosen)
  const [pageW, pageH] = settings.pageSize === 'LETTER' ? [612, 792] : [595.28, 841.89];
  const marginMap: Record<WordExportSettings['margins'], number> = {
    narrow: 34,
    normal: 44,
    wide: 54,
  };
  const marginX = marginMap[settings.margins];
  const marginTop = 38;
  const marginBottom = 38;
  const usableWidth = pageW - marginX * 2;
  const availableHeight = pageH - marginTop - marginBottom;

  const accentColor = hexToRgbColor(settings.accentHex);
  const inkColor = rgb(0.11, 0.13, 0.18);
  const mutedColor = rgb(0.36, 0.38, 0.45);
  const ruleColor = rgb(0.84, 0.85, 0.89);
  const textAlign = settings.textAlign || 'left';
  const isJustified = textAlign === 'justify';
  const sigDims = getSignatureDimensions(settings.signatureSize);
  const effectiveSigMode: 'drawn' | 'image' | 'none' =
    settings.signatureMode === 'image' && settings.signatureDataUrl
      ? 'image'
      : settings.signatureMode === 'none'
        ? 'none'
        : 'drawn';

  // Helper to embed uploaded signature image if selected
  const embeddedSig = await (async () => {
    if (effectiveSigMode !== 'image' || !settings.signatureDataUrl) return null;
    const parsed = dataUrlToBytes(settings.signatureDataUrl);
    if (!parsed) return null;
    try {
      const img =
        parsed.type === 'png'
          ? await pdfDoc.embedPng(parsed.bytes)
          : await pdfDoc.embedJpg(parsed.bytes);
      const scale = Math.min(sigDims.pdfH / img.height, 165 / img.width);
      return { img, w: img.width * scale, h: img.height * scale };
    } catch {
      return null;
    }
  })();

  const drawSignatureBlock = (targetY: number): number => {
    if (effectiveSigMode === 'none') {
      return targetY - 12;
    }
    if (embeddedSig) {
      targetY -= embeddedSig.h + 4;
      page.drawImage(embeddedSig.img, {
        x: marginX,
        y: targetY,
        width: embeddedSig.w,
        height: embeddedSig.h,
      });
      return targetY - 6;
    }
    const scale = sigDims.pdfH / 50;
    page.drawSvgPath(SIGNATURE_SVG_PATH, {
      x: marginX - 2,
      y: targetY,
      scale,
      borderColor: accentColor,
      borderWidth: 1.35,
    });
    return targetY - (sigDims.pdfH + 6);
  };

  const page = pdfDoc.addPage([pageW, pageH]);

  // Accent bar at very top of A4 sheet
  page.drawRectangle({
    x: 0,
    y: pageH - 5,
    width: pageW,
    height: 5,
    color: accentColor,
  });

  if (!meta.isCV) {
    // ────────── COVER LETTER / ANSCHREIBEN (1-page A4 auto-fit + 2-column header + bold 11pt subject + vector signature) ──────────
    const letter = parseCoverLetterParts(trimmed, docId, job, profile);
    const colGap = 24;
    const leftColW = usableWidth * 0.52;
    const rightColW = usableWidth - leftColW - colGap;

    const headerHeightEstimate = 152;
    const closingHeightEstimate = 98;
    const subjectSize = 11; // Always bold 11 pt per specification

    const computeBodyHeight = (fontSize: number, lineMult: number, paraGap: number) => {
      let h = headerHeightEstimate + 20 + subjectSize * 1.4 + 20 + fontSize * 1.5 + 16;
      const step = fontSize * lineMult;
      for (const p of letter.bodyParagraphs) {
        const lines = wrapText(toWinAnsiSafe(p), regularFont, fontSize, usableWidth);
        h += lines.length * step + paraGap;
      }
      h += closingHeightEstimate;
      return h;
    };

    // Auto-fit strictly onto 1 full balanced A4 page
    let bodyFontSize = Math.min(11, Math.max(9.5, settings.sizePt));
    let lineMult = 1.48;
    let paraGap = 13;

    while (computeBodyHeight(bodyFontSize, lineMult, paraGap) > availableHeight && bodyFontSize > 8.2) {
      if (lineMult > 1.32) {
        lineMult = Number((lineMult - 0.04).toFixed(2));
      } else if (paraGap > 8) {
        paraGap -= 1.5;
      } else {
        bodyFontSize = Number((bodyFontSize - 0.25).toFixed(2));
      }
    }

    // Fill page nicely if text is slightly short
    while (computeBodyHeight(bodyFontSize, lineMult, paraGap) < availableHeight * 0.84 && lineMult < 1.66) {
      lineMult = Number((lineMult + 0.03).toFixed(2));
      paraGap += 1.5;
    }

    let y = pageH - marginTop - 8;

    // 1. Top Heading: ANSCHREIBEN / COVER LETTER
    page.drawText(toWinAnsiSafe(letter.heading), {
      x: marginX,
      y: y - 19,
      size: 19,
      font: boldFont,
      color: accentColor,
    });
    y -= 28;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageW - marginX, y },
      thickness: 1.25,
      color: accentColor,
      opacity: 0.85,
    });
    y -= 20;

    // 2. Two-column Address Block (Left: Recipient | Right: Sender — NO LinkedIn, NO University)
    const blockStartY = y;
    const addrSize = 9.3;
    const addrStep = 13.5;

    let leftY = blockStartY;
    page.drawText(toWinAnsiSafe(letter.recipientLabel), {
      x: marginX,
      y: leftY - addrSize,
      size: 8.5,
      font: boldFont,
      color: mutedColor,
    });
    leftY -= addrStep;

    for (const w of wrapText(toWinAnsiSafe(letter.recipientCompany), boldFont, addrSize + 0.5, leftColW)) {
      page.drawText(w, { x: marginX, y: leftY - addrSize, size: addrSize + 0.5, font: boldFont, color: inkColor });
      leftY -= addrStep;
    }
    for (const w of wrapText(toWinAnsiSafe(letter.recipientDept), regularFont, addrSize, leftColW)) {
      page.drawText(w, { x: marginX, y: leftY - addrSize, size: addrSize, font: regularFont, color: inkColor });
      leftY -= addrStep;
    }
    for (const w of wrapText(toWinAnsiSafe(letter.recipientAddress), regularFont, addrSize, leftColW)) {
      page.drawText(w, { x: marginX, y: leftY - addrSize, size: addrSize, font: regularFont, color: mutedColor });
      leftY -= addrStep;
    }

    let rightY = blockStartY;
    const drawRightLine = (val: string, fontObj: typeof regularFont, size: number, colorObj: typeof inkColor) => {
      const safe = toWinAnsiSafe(val);
      const textW = fontObj.widthOfTextAtSize(safe, size);
      page.drawText(safe, {
        x: Math.max(marginX + leftColW + colGap, pageW - marginX - textW),
        y: rightY - size,
        size,
        font: fontObj,
        color: colorObj,
      });
      rightY -= addrStep;
    };

    const clippedRight = (s: string, f: typeof regularFont, sz: number) =>
      wrapText(toWinAnsiSafe(s), f, sz, rightColW)[0] || '';

    drawRightLine(clippedRight(letter.senderName, boldFont, addrSize + 0.6), boldFont, addrSize + 0.6, inkColor);
    drawRightLine(clippedRight(letter.senderDesignation, regularFont, addrSize), regularFont, addrSize, accentColor);
    drawRightLine(clippedRight(letter.senderEmail, regularFont, addrSize), regularFont, addrSize, mutedColor);
    drawRightLine(clippedRight(letter.senderPhone, regularFont, addrSize), regularFont, addrSize, mutedColor);
    drawRightLine(clippedRight(letter.senderAddress, regularFont, addrSize), regularFont, addrSize, mutedColor);
    drawRightLine(letter.dateText, regularFont, 8.6, mutedColor);

    y = Math.min(leftY, rightY) - 18;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageW - marginX, y },
      thickness: 0.6,
      color: ruleColor,
    });
    y -= 26;

    // 3. Bold 11pt Subject Line
    for (const w of wrapText(toWinAnsiSafe(letter.subject), boldFont, subjectSize, usableWidth)) {
      page.drawText(w, {
        x: marginX,
        y: y - subjectSize,
        size: subjectSize,
        font: boldFont,
        color: inkColor,
      });
      y -= subjectSize * 1.45;
    }
    y -= 14;

    // 4. Salutation
    page.drawText(toWinAnsiSafe(letter.salutation), {
      x: marginX,
      y: y - bodyFontSize,
      size: bodyFontSize,
      font: regularFont,
      color: inkColor,
    });
    y -= bodyFontSize * 1.55 + 8;

    // 5. 4-Paragraph Body
    const step = bodyFontSize * lineMult;
    for (const para of letter.bodyParagraphs) {
      const wrapped = wrapText(toWinAnsiSafe(para), regularFont, bodyFontSize, usableWidth);
      for (let i = 0; i < wrapped.length; i++) {
        if (y - step < marginBottom + 78) break;
        const lineAlign =
          textAlign === 'justify'
            ? i < wrapped.length - 1
              ? 'justify'
              : 'left'
            : textAlign;
        drawLineWithAlign(
          page,
          wrapped[i],
          marginX,
          y - bodyFontSize,
          bodyFontSize,
          regularFont,
          inkColor,
          usableWidth,
          lineAlign
        );
        y -= step;
      }
      y -= paraGap;
    }

    // 6. Closing + Signature (Uploaded image or Drawn vector) + Printed Name
    const minClosingY = marginBottom + (effectiveSigMode === 'none' ? 40 : sigDims.pdfH + 40);
    y = Math.max(minClosingY, y - 6);
    page.drawText(toWinAnsiSafe(letter.closing), {
      x: marginX,
      y: y - bodyFontSize,
      size: bodyFontSize,
      font: regularFont,
      color: inkColor,
    });
    y -= bodyFontSize + 8;

    y = drawSignatureBlock(y);

    page.drawText(toWinAnsiSafe(letter.signatureName), {
      x: marginX,
      y: y - bodyFontSize,
      size: bodyFontSize,
      font: boldFont,
      color: inkColor,
    });
  } else {
    // ────────── CV / RESUME (German DIN 5008 / International single-page A4 auto-fit layout) ──────────
    const lines = trimmed.split(/\r?\n/);
    const kinds = classifyCvLines(lines);
    const showCvSig = settings.showCvSignature !== false && effectiveSigMode !== 'none';
    const cvSigReserve = showCvSig ? sigDims.pdfH + 38 : 0;
    const cvEyebrow = meta.language === 'de' ? 'LEBENSLAUF' : 'CURRICULUM VITAE';
    const cvContentAvail = availableHeight - cvSigReserve;

    const measureCv = (baseSize: number, lineMult: number, secGap: number) => {
      let total = 18;
      for (let idx = 0; idx < lines.length; idx++) {
        const clean = toWinAnsiSafe(lines[idx].trim());
        const kind = kinds[idx];
        if (kind === 'blank') {
          total += baseSize * 0.36;
          continue;
        }
        if (kind === 'name') {
          total += (baseSize + 7) * 1.24;
          continue;
        }
        if (kind === 'contact') {
          total += Math.max(7.2, baseSize - 0.6) * 1.38;
          continue;
        }
        if (kind === 'heading') {
          total += secGap + baseSize + 9;
          continue;
        }
        if (kind === 'entryCompanyRow') {
          const titleSize = baseSize + 0.7;
          total += 4 + titleSize * 1.25;
          continue;
        }
        if (kind === 'entryRole') {
          const roleSize = Math.max(7.4, baseSize - 0.1);
          const wrapped = wrapText(clean, boldFont, roleSize, usableWidth);
          total += 1.5 + wrapped.length * roleSize * (lineMult - 0.04) + 1.5;
          continue;
        }
        if (kind === 'entryTitle') {
          const titleSize = baseSize + 1;
          const wrapped = wrapText(clean, boldFont, titleSize, usableWidth);
          total += 4 + wrapped.length * titleSize * (lineMult - 0.04);
          continue;
        }
        if (kind === 'entryOrg') {
          const orgSize = Math.max(7.2, baseSize - 0.2);
          total += 1.5 + orgSize * (lineMult - 0.04);
          continue;
        }
        if (kind === 'entryDate') {
          const dateSize = Math.max(7.1, baseSize - 0.6);
          total += 1.5 + dateSize * 1.35 + 2.5;
          continue;
        }
        if (kind === 'skill') {
          const wrapped = wrapText(clean, regularFont, baseSize, usableWidth);
          total += wrapped.length * baseSize * lineMult + 2.2;
          continue;
        }
        if (kind === 'bullet') {
          const wrapped = wrapText(clean.replace(/^[-*]\s+/, ''), regularFont, baseSize, usableWidth - 12);
          total += wrapped.length * baseSize * lineMult + 1;
          continue;
        }
        const wrapped = wrapText(clean, regularFont, baseSize, usableWidth);
        total += wrapped.length * baseSize * lineMult + 0.7;
      }
      return total;
    };

    let baseSize = Math.min(9.6, Math.max(8.2, settings.sizePt - 0.8));
    let lineMult = 1.22;
    let secGap = 8;

    while (measureCv(baseSize, lineMult, secGap) > cvContentAvail && baseSize > 6.4) {
      if (lineMult > 1.12) {
        lineMult = Number((lineMult - 0.02).toFixed(2));
      } else if (secGap > 4) {
        secGap -= 0.75;
      } else {
        baseSize = Number((baseSize - 0.2).toFixed(2));
      }
    }

    while (measureCv(baseSize, lineMult, secGap) < cvContentAvail * 0.84 && baseSize < 9.8) {
      lineMult = Number((lineMult + 0.02).toFixed(2));
      if (lineMult >= 1.32) {
        baseSize = Number((baseSize + 0.15).toFixed(2));
        lineMult = 1.22;
      }
    }

    let y = pageH - marginTop;

    // Optional uploaded profile photo placed cleanly at top-right of CV header
    if (settings.showPhoto !== false && settings.photoDataUrl) {
      const parsedPhoto = dataUrlToBytes(settings.photoDataUrl);
      if (parsedPhoto) {
        try {
          const pImg =
            parsedPhoto.type === 'png'
              ? await pdfDoc.embedPng(parsedPhoto.bytes)
              : await pdfDoc.embedJpg(parsedPhoto.bytes);
          const pd = getPhotoDimensions(settings.photoSize, settings.photoShape);
          const boxW = Math.min(62, pd.w * 0.72);
          const boxH = Math.min(72, pd.h * 0.72);
          const scale = Math.min(boxW / pImg.width, boxH / pImg.height);
          const dw = pImg.width * scale;
          const dh = pImg.height * scale;
          page.drawImage(pImg, {
            x: pageW - marginX - dw,
            y: y - dh,
            width: dw,
            height: dh,
          });
        } catch {
          // ignore invalid image
        }
      }
    }

    // Subtle German DIN standard document title eyebrow
    page.drawText(cvEyebrow, {
      x: marginX,
      y: y - 8,
      size: 7.5,
      font: boldFont,
      color: mutedColor,
    });
    y -= 13;

    for (let idx = 0; idx < lines.length; idx++) {
      const raw = lines[idx];
      const clean = toWinAnsiSafe(raw.trim());
      const kind = kinds[idx];

      if (kind === 'blank') {
        y -= baseSize * 0.34;
        continue;
      }

      if (kind === 'name') {
        const nameSize = baseSize + 7;
        page.drawText(clean, {
          x: marginX,
          y: y - nameSize,
          size: nameSize,
          font: boldFont,
          color: accentColor,
        });
        y -= nameSize * 1.2;
        continue;
      }

      if (kind === 'contact') {
        const contactSize = Math.max(7.2, baseSize - 0.6);
        page.drawText(clean, {
          x: marginX,
          y: y - contactSize,
          size: contactSize,
          font: regularFont,
          color: mutedColor,
        });
        y -= contactSize * 1.38;
        continue;
      }

      if (kind === 'heading') {
        y -= secGap;
        page.drawText(clean.toUpperCase(), {
          x: marginX,
          y: y - (baseSize + 0.3),
          size: baseSize + 0.3,
          font: boldFont,
          color: accentColor,
        });
        y -= baseSize + 3.2;
        page.drawLine({
          start: { x: marginX, y },
          end: { x: pageW - marginX, y },
          thickness: 0.9,
          color: accentColor,
          opacity: 0.55,
        });
        y -= 5;
        continue;
      }

      // 10/10 ATS Company · Location BOLD left | Date RIGHT
      if (kind === 'entryCompanyRow') {
        const piped = splitPipeLine(clean);
        const compText = piped ? (piped.middle ? `${piped.left} · ${piped.middle}` : piped.left) : clean;
        const dateText = piped?.right || '';
        const titleSize = baseSize + 0.7;
        const dateSize = Math.max(7.2, baseSize - 0.4);
        const step = titleSize * 1.25;
        y -= 3.5;
        if (y - step >= marginBottom + cvSigReserve) {
          page.drawText(compText, {
            x: marginX,
            y: y - titleSize,
            size: titleSize,
            font: boldFont,
            color: inkColor,
          });
          if (dateText) {
            const dw = boldFont.widthOfTextAtSize(dateText, dateSize);
            page.drawText(dateText, {
              x: pageW - marginX - dw,
              y: y - titleSize + 0.5,
              size: dateSize,
              font: boldFont,
              color: accentColor,
            });
          }
          y -= step;
        }
        continue;
      }

      // Role / Degree line below Company with clean spacing
      if (kind === 'entryRole') {
        const roleSize = Math.max(7.4, baseSize - 0.1);
        const step = roleSize * (lineMult - 0.04);
        y -= 1;
        for (const w of wrapText(clean, regularFont, roleSize, usableWidth)) {
          if (y - step < marginBottom + cvSigReserve) break;
          page.drawText(w, {
            x: marginX,
            y: y - roleSize,
            size: roleSize,
            font: regularFont,
            color: rgb(0.18, 0.21, 0.28),
          });
          y -= step;
        }
        y -= 1.5;
        continue;
      }

      // Legacy fallback: Bold, slightly larger Job Title or Degree Title
      if (kind === 'entryTitle') {
        const titleSize = baseSize + 1;
        const step = titleSize * (lineMult - 0.04);
        y -= 3.5;
        for (const w of wrapText(clean, boldFont, titleSize, usableWidth)) {
          if (y - step < marginBottom + cvSigReserve) break;
          page.drawText(w, {
            x: marginX,
            y: y - titleSize,
            size: titleSize,
            font: boldFont,
            color: inkColor,
          });
          y -= step;
        }
        continue;
      }

      // Company / University line cleanly below title with a little gap
      if (kind === 'entryOrg') {
        const orgSize = Math.max(7.2, baseSize - 0.2);
        const step = orgSize * (lineMult - 0.04);
        y -= 1;
        for (const w of wrapText(clean, regularFont, orgSize, usableWidth)) {
          if (y - step < marginBottom + cvSigReserve) break;
          page.drawText(w, {
            x: marginX,
            y: y - orgSize,
            size: orgSize,
            font: regularFont,
            color: rgb(0.24, 0.27, 0.33),
          });
          y -= step;
        }
        continue;
      }

      // Left-aligned date line right above the description/bullets
      if (kind === 'entryDate') {
        const dateSize = Math.max(7.1, baseSize - 0.6);
        const step = dateSize * 1.35;
        y -= 1;
        if (y - step >= marginBottom + cvSigReserve) {
          page.drawText(clean, {
            x: marginX,
            y: y - dateSize,
            size: dateSize,
            font: boldFont,
            color: accentColor,
          });
          y -= step + 2.5;
        }
        continue;
      }

      // Categorized Skills with bold category label & clear spacing
      if (kind === 'skill') {
        const skillRow = splitSkillLabel(clean);
        if (skillRow) {
          const step = baseSize * lineMult;
          const labelWithColon = `${skillRow.label}: `;
          const labelW = boldFont.widthOfTextAtSize(labelWithColon, baseSize);
          const firstLineAvail = Math.max(90, usableWidth - labelW);
          const firstWrapped = wrapText(skillRow.value, regularFont, baseSize, firstLineAvail);
          if (y - step >= marginBottom + cvSigReserve) {
            page.drawText(labelWithColon, {
              x: marginX,
              y: y - baseSize,
              size: baseSize,
              font: boldFont,
              color: inkColor,
            });
            page.drawText(firstWrapped[0] || '', {
              x: marginX + labelW,
              y: y - baseSize,
              size: baseSize,
              font: regularFont,
              color: inkColor,
            });
            y -= step;
          }
          const restText = firstWrapped.slice(1).join(' ');
          if (restText) {
            for (const w of wrapText(restText, regularFont, baseSize, usableWidth)) {
              if (y - step < marginBottom + cvSigReserve) break;
              page.drawText(w, {
                x: marginX,
                y: y - baseSize,
                size: baseSize,
                font: regularFont,
                color: inkColor,
              });
              y -= step;
            }
          }
          y -= 2.2;
          continue;
        }
      }

      if (kind === 'bullet') {
        const bodyText = clean.replace(/^[-*]\s+/, '');
        const step = baseSize * lineMult;
        const wrapped = wrapText(bodyText, regularFont, baseSize, usableWidth - 12);
        for (let i = 0; i < wrapped.length; i++) {
          if (y - step < marginBottom + cvSigReserve) break;
          if (i === 0) {
            page.drawText('-', {
              x: marginX + 2,
              y: y - baseSize,
              size: baseSize,
              font: boldFont,
              color: accentColor,
            });
          }
          drawLineWithAlign(
            page,
            wrapped[i],
            marginX + 12,
            y - baseSize,
            baseSize,
            regularFont,
            inkColor,
            usableWidth - 12,
            textAlign === 'justify' ? (i < wrapped.length - 1 ? 'justify' : 'left') : textAlign
          );
          y -= step;
        }
        y -= 1;
        continue;
      }

      const step = baseSize * lineMult;
      const wrapped = wrapText(clean, regularFont, baseSize, usableWidth);
      for (let i = 0; i < wrapped.length; i++) {
        if (y - step < marginBottom + cvSigReserve) break;
        drawLineWithAlign(
          page,
          wrapped[i],
          marginX,
          y - baseSize,
          baseSize,
          regularFont,
          inkColor,
          usableWidth,
          textAlign === 'justify' ? (i < wrapped.length - 1 ? 'justify' : 'left') : textAlign
        );
        y -= step;
      }
      y -= 0.7;
    }

    // German standard Place, Date + Signature + Name footer on Lebenslauf (and English CV if enabled)
    if (showCvSig) {
      let sigY = Math.max(marginBottom + sigDims.pdfH + 18, Math.min(y - 12, marginBottom + sigDims.pdfH + 34));
      const placeDate = formatPlaceAndDate(profile?.city, meta.language === 'de');
      page.drawText(toWinAnsiSafe(placeDate), {
        x: marginX,
        y: sigY - 8.5,
        size: 8.5,
        font: regularFont,
        color: mutedColor,
      });
      sigY -= 14;
      sigY = drawSignatureBlock(sigY);
      page.drawText(toWinAnsiSafe(profile?.fullName || authorName), {
        x: marginX,
        y: sigY - 8.5,
        size: 8.5,
        font: boldFont,
        color: inkColor,
      });
    }
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = meta.pdfFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1800);
}

export async function exportDocumentToWord(
  docId: DocId,
  text: string,
  settings: WordExportSettings,
  job?: Partial<JobData>,
  profile?: Partial<MasterProfile>
): Promise<void> {
  const trimmed = text.trim();
  if (trimmed.length < 40) {
    throw new Error('Add or generate document text before exporting to Word.');
  }

  const pageSize =
    settings.pageSize === 'LETTER'
      ? { width: 12240, height: 15840 }
      : { width: 11906, height: 16838 };
  const marginMap: Record<WordExportSettings['margins'], number> = {
    narrow: 600,
    normal: 800,
    wide: 1050,
  };
  const margin = marginMap[settings.margins];
  const accent = settings.accentHex.replace('#', '');
  const isCV = docId.endsWith('CV');
  const isGerman = docId.startsWith('de');
  const sigDims = getSignatureDimensions(settings.signatureSize);
  const wantImageSig = settings.signatureMode === 'image' && !!settings.signatureDataUrl;
  const sigImageRun = await (async (): Promise<Paragraph | null> => {
    if (!wantImageSig || !settings.signatureDataUrl) return null;
    const parsed = dataUrlToBytes(settings.signatureDataUrl);
    if (!parsed) return null;
    const aspect = await resolveImageAspect(settings.signatureDataUrl, parsed.bytes, parsed.type);
    const height = sigDims.docxH;
    const width = Math.min(180, Math.round(height * aspect));
    return new Paragraph({
      children: [
        new ImageRun({
          data: parsed.bytes,
          transformation: { width, height },
          type: parsed.type,
        }),
      ],
      spacing: { before: 60, after: 60 },
    });
  })();

  let children: Array<Paragraph | Table> = [];

  if (!isCV) {
    const letter = parseCoverLetterParts(trimmed, docId, job, profile);
    const noBorder = {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    };

    const addressTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        ...noBorder,
        insideHorizontal: noBorder.top,
        insideVertical: noBorder.top,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({ children: [new TextRun({ text: letter.recipientLabel, bold: true, font: settings.font, size: 17, color: '5D5B70' })] }),
                new Paragraph({ children: [new TextRun({ text: letter.recipientCompany, bold: true, font: settings.font, size: 20, color: '1F2433' })] }),
                new Paragraph({ children: [new TextRun({ text: letter.recipientDept, font: settings.font, size: 19, color: '1F2433' })] }),
                new Paragraph({ children: [new TextRun({ text: letter.recipientAddress, font: settings.font, size: 19, color: '5D5B70' })] }),
              ],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: noBorder,
              children: [
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.senderName, bold: true, font: settings.font, size: 20, color: '1F2433' })] }),
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.senderDesignation, font: settings.font, size: 19, color: accent })] }),
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.senderEmail, font: settings.font, size: 18, color: '5D5B70' })] }),
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.senderPhone, font: settings.font, size: 18, color: '5D5B70' })] }),
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.senderAddress, font: settings.font, size: 18, color: '5D5B70' })] }),
                new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: letter.dateText, font: settings.font, size: 17, color: '5D5B70' })] }),
              ],
            }),
          ],
        }),
      ],
    });

    children = [
      new Paragraph({
        children: [new TextRun({ text: letter.heading, bold: true, font: settings.font, size: 32, color: accent })],
        spacing: { after: 180 },
      }),
      addressTable,
      new Paragraph({ children: [], spacing: { after: 200 } }),
      new Paragraph({
        children: [new TextRun({ text: letter.subject, bold: true, font: settings.font, size: 22, color: '1F2433' })],
        spacing: { after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: letter.salutation, font: settings.font, size: Math.round(settings.sizePt * 2), color: '1F2433' })],
        spacing: { after: 160 },
      }),
      ...letter.bodyParagraphs.map(
        (p) =>
          new Paragraph({
            alignment:
              settings.textAlign === 'justify'
                ? AlignmentType.JUSTIFIED
                : settings.textAlign === 'center'
                  ? AlignmentType.CENTER
                  : settings.textAlign === 'right'
                    ? AlignmentType.RIGHT
                    : AlignmentType.LEFT,
            children: [new TextRun({ text: p, font: settings.font, size: Math.round(settings.sizePt * 2), color: '1F2433' })],
            spacing: { after: 150, line: settings.lineSpacing },
          })
      ),
      new Paragraph({
        children: [new TextRun({ text: letter.closing, font: settings.font, size: Math.round(settings.sizePt * 2), color: '1F2433' })],
        spacing: { before: 120, after: sigImageRun ? 60 : 280 },
      }),
      ...(sigImageRun ? [sigImageRun] : []),
      new Paragraph({
        children: [new TextRun({ text: letter.signatureName, bold: true, font: settings.font, size: Math.round(settings.sizePt * 2), color: '1F2433' })],
      }),
    ];
  } else {
    const lines = trimmed.split(/\r?\n/);
    const photoParagraph = await (async (): Promise<Paragraph | null> => {
      if (settings.showPhoto === false || !settings.photoDataUrl) return null;
      const parsed = dataUrlToBytes(settings.photoDataUrl);
      if (!parsed) return null;
      const aspect = await resolveImageAspect(settings.photoDataUrl, parsed.bytes, parsed.type);
      const pd = getPhotoDimensions(settings.photoSize, settings.photoShape);
      const h = Math.min(82, pd.h);
      const w = Math.round(h * aspect);
      return new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new ImageRun({
            data: parsed.bytes,
            transformation: { width: Math.min(82, w), height: h },
            type: parsed.type,
          }),
        ],
        spacing: { after: 60 },
      });
    })();

    const cvChildren: Paragraph[] = [
      ...(photoParagraph ? [photoParagraph] : []),
      new Paragraph({
        children: [
          new TextRun({
            text: isGerman ? 'LEBENSLAUF' : 'CURRICULUM VITAE',
            bold: true,
            font: settings.font,
            size: 16,
            color: '667085',
          }),
        ],
        spacing: { after: 40 },
      }),
    ];

    const kinds = classifyCvLines(lines);
    const bodyTabRight = pageSize.width - margin * 2;
    lines.forEach((line, i) => {
      const t = line.trim();
      const kind = kinds[i];
      if (kind === 'blank') {
        cvChildren.push(new Paragraph({ children: [], spacing: { after: 38 } }));
        return;
      }
      if (kind === 'entryCompanyRow') {
        const piped = splitPipeLine(t);
        const compText = piped ? (piped.middle ? `${piped.left} · ${piped.middle}` : piped.left) : t;
        const dateText = piped?.right || '';
        cvChildren.push(
          new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: bodyTabRight }],
            children: [
              new TextRun({
                text: compText,
                bold: true,
                font: settings.font,
                size: Math.round((settings.sizePt + 0.7) * 2),
                color: '111827',
              }),
              ...(dateText
                ? [
                    new TextRun({
                      text: `\t${dateText}`,
                      bold: true,
                      font: settings.font,
                      size: Math.round((settings.sizePt - 0.5) * 2),
                      color: accent,
                    }),
                  ]
                : []),
            ],
            spacing: { before: 105, after: 18 },
          })
        );
        return;
      }
      if (kind === 'entryRole') {
        cvChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: t,
                font: settings.font,
                size: Math.round(settings.sizePt * 2) - 1,
                color: '2E3545',
              }),
            ],
            spacing: { after: 28 },
          })
        );
        return;
      }
      if (kind === 'entryTitle') {
        cvChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: t,
                bold: true,
                font: settings.font,
                size: Math.round((settings.sizePt + 1) * 2),
                color: '111827',
              }),
            ],
            spacing: { before: 100, after: 18 },
          })
        );
        return;
      }
      if (kind === 'entryOrg') {
        cvChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: t,
                font: settings.font,
                size: Math.round(settings.sizePt * 2) - 1,
                color: '374151',
              }),
            ],
            spacing: { after: 14 },
          })
        );
        return;
      }
      if (kind === 'entryDate') {
        cvChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: t,
                bold: true,
                font: settings.font,
                size: Math.round(settings.sizePt * 2) - 2,
                color: accent,
              }),
            ],
            spacing: { after: 38 },
          })
        );
        return;
      }
      if (kind === 'skill') {
        const skillRow = splitSkillLabel(t);
        if (skillRow) {
          cvChildren.push(
            new Paragraph({
              children: [
                new TextRun({ text: `${skillRow.label}: `, bold: true, font: settings.font, size: Math.round(settings.sizePt * 2), color: '111827' }),
                new TextRun({ text: skillRow.value, font: settings.font, size: Math.round(settings.sizePt * 2), color: '1F2433' }),
              ],
              spacing: { after: 55, line: Math.min(settings.lineSpacing, 255) },
            })
          );
          return;
        }
      }

      const isName = kind === 'name';
      const isHeading = kind === 'heading';
      const isBullet = kind === 'bullet';
      const content = isBullet ? t.replace(/^[-•▪●*]\s*/, '') : t;
      cvChildren.push(
        new Paragraph({
          alignment:
            !isName && !isHeading && kind !== 'contact'
              ? settings.textAlign === 'justify'
                ? AlignmentType.JUSTIFIED
                : settings.textAlign === 'center'
                  ? AlignmentType.CENTER
                  : settings.textAlign === 'right'
                    ? AlignmentType.RIGHT
                    : AlignmentType.LEFT
              : AlignmentType.LEFT,
          border: isHeading
            ? { bottom: { color: accent, space: 2, style: BorderStyle.SINGLE, size: 6 } }
            : undefined,
          children: [
            new TextRun({
              text: content,
              bold: isName || isHeading,
              font: settings.font,
              size: isName ? 30 : isHeading ? 21 : kind === 'contact' ? Math.round(settings.sizePt * 2) - 2 : Math.round(settings.sizePt * 2),
              color: isName || isHeading ? accent : kind === 'contact' ? '5D5B70' : '1F2433',
            }),
          ],
          heading: isHeading ? HeadingLevel.HEADING_2 : undefined,
          bullet: isBullet ? { level: 0 } : undefined,
          spacing: {
            before: isHeading ? 120 : 0,
            after: isName ? 50 : isHeading ? 55 : 32,
            line: Math.min(settings.lineSpacing, 255),
          },
        })
      );
    });

    if (settings.showCvSignature !== false && settings.signatureMode !== 'none') {
      cvChildren.push(
        new Paragraph({
          children: [
            new TextRun({
              text: formatPlaceAndDate(profile?.city, isGerman),
              font: settings.font,
              size: 18,
              color: '5D5B70',
            }),
          ],
          spacing: { before: 200, after: sigImageRun ? 40 : 200 },
        })
      );
      if (sigImageRun) cvChildren.push(sigImageRun);
      cvChildren.push(
        new Paragraph({
          children: [
            new TextRun({
              text: profile?.fullName || 'Shanmuga Srinivas Theru',
              bold: true,
              font: settings.font,
              size: 18,
              color: '1F2433',
            }),
          ],
        })
      );
    }
    children = cvChildren;
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: pageSize,
            margin: { top: margin, right: margin, bottom: margin, left: margin },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = DOC_META[docId].docxFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1800);
}

export function exportApplicationsToCsv(rows: ApplicationRow[]): void {
  const cols: (keyof ApplicationRow)[] = [
    'date',
    'company',
    'role',
    'location',
    'phone',
    'website',
    'careerLink',
    'status',
    'notes',
  ];
  const csv = [
    cols.join(','),
    ...rows.map((r) =>
      cols.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'rolecraft-applications.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function findMatchingKeywords(text: string, pool: string[]): string[] {
  const lower = text.toLowerCase();
  return pool.filter((k) => lower.includes(k.toLowerCase()));
}
