import { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Camera,
  Check,
  Circle,
  Download,
  Eye,
  FileDown,
  FileEdit,
  FlipHorizontal2,
  Highlighter,
  List,
  PenLine,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type {
  AtsCheckResult,
  CvLayoutMode,
  DocId,
  JobData,
  KeywordPlacement,
  MasterProfile,
  WordExportSettings,
} from '../types';
import { DOC_META, WORD_HEADING_COLORS, getTemplatesForDoc } from '../data/templates';
import {
  SIGNATURE_SVG_PATH,
  classifyCvLines,
  countWords,
  exportDocumentToPdfA,
  exportDocumentToWord,
  formatPlaceAndDate,
  getPhotoDimensions,
  getSignatureDimensions,
  parseCoverLetterParts,
  parseStructuredCv,
  runAtsCheck,
  splitPipeLine,
  splitSkillLabel,
} from '../utils/export';

interface DocumentEditorViewProps {
  docId: DocId;
  content: string;
  templateId: string;
  wordSettings: WordExportSettings;
  keywordPlacements: KeywordPlacement[];
  job: JobData;
  profile: MasterProfile;
  authorName: string;
  onContentChange: (next: string) => void;
  onTemplateChange: (nextTemplateId: string) => void;
  onWordSettingsChange: (next: WordExportSettings) => void;
  onResetStarter: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightKeywordsInText(text: string, keywords: string[]) {
  const unique = Array.from(new Set(keywords.map((k) => k.trim()).filter((k) => k.length >= 2)));
  if (!unique.length) return text;
  const pattern = new RegExp(`(${unique.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const lowerSet = new Set(unique.map((k) => k.toLowerCase()));
  return parts.map((part, i) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark key={i} className="bg-[#fef08a] text-[#211519] rounded-[2px] px-0.5 print:bg-transparent">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function DocumentEditorView({
  docId,
  content,
  templateId,
  wordSettings,
  keywordPlacements,
  job,
  profile,
  authorName,
  onContentChange,
  onTemplateChange,
  onWordSettingsChange,
  onResetStarter,
  onNotify,
}: DocumentEditorViewProps) {
  const meta = DOC_META[docId];
  const templates = useMemo(() => getTemplatesForDoc(docId), [docId]);
  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) || templates[0],
    [templates, templateId]
  );

  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [showHighlights, setShowHighlights] = useState(true);
  const [showLayoutControls, setShowLayoutControls] = useState(true);
  const [exportingWord, setExportingWord] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [atsResults, setAtsResults] = useState<AtsCheckResult[] | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sigFileInputRef = useRef<HTMLInputElement>(null);
  const photoFileInputRef = useRef<HTMLInputElement>(null);

  const words = useMemo(() => countWords(content), [content]);
  const lines = useMemo(() => content.replace(/\r/g, '').split('\n'), [content]);
  const activeKeywords = useMemo(
    () => keywordPlacements.map((p) => p.keyword).filter(Boolean),
    [keywordPlacements]
  );

  const textAlign = wordSettings.textAlign || 'left';
  const alignClass =
    textAlign === 'justify'
      ? 'text-justify hyphens-auto'
      : textAlign === 'center'
        ? 'text-center'
        : textAlign === 'right'
          ? 'text-right'
          : 'text-left';
  const signatureMode: 'drawn' | 'image' | 'none' =
    wordSettings.signatureMode === 'image' && wordSettings.signatureDataUrl
      ? 'image'
      : wordSettings.signatureMode === 'none'
        ? 'none'
        : 'drawn';
  const signatureSize = wordSettings.signatureSize || 'md';
  const showCvSignature = wordSettings.showCvSignature !== false;
  const sigDims = getSignatureDimensions(signatureSize);
  const photoShape = wordSettings.photoShape || 'circle';
  const photoMirror = Boolean(wordSettings.photoMirror);
  const photoSize = wordSettings.photoSize || 'md';
  const showPhoto = wordSettings.showPhoto !== false && Boolean(wordSettings.photoDataUrl);
  const photoDims = getPhotoDimensions(photoSize, photoShape);
  const layoutMode: CvLayoutMode = activeTemplate.layoutMode || 'de-standard';

  const effectiveSettings: WordExportSettings = useMemo(
    () => ({
      ...wordSettings,
      textAlign,
      signatureMode,
      signatureSize,
      showCvSignature,
      photoShape,
      photoMirror,
      photoSize,
      accentHex: wordSettings.accentHex || activeTemplate.accent.replace('#', ''),
    }),
    [wordSettings, textAlign, signatureMode, signatureSize, showCvSignature, photoShape, photoMirror, photoSize, activeTemplate.accent]
  );

  const accentHex = `#${effectiveSettings.accentHex.replace('#', '')}`;

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      onNotify('Upload a PNG, JPG, or WebP profile photo.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onWordSettingsChange({
          ...wordSettings,
          photoDataUrl: dataUrl,
          showPhoto: true,
        });
        onNotify('Profile photo uploaded. Choose Circle, Square, Rectangle, Oval, or Mirror.');
      };
      img.onerror = () => onNotify('Could not read photo file.', 'error');
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const renderProfilePhoto = (darkBg = false) => {
    if (!showPhoto || !wordSettings.photoDataUrl) return null;
    const radiusStyle =
      photoShape === 'circle'
        ? '9999px'
        : photoShape === 'oval'
          ? '50% / 50%'
          : photoShape === 'square'
            ? '10px'
            : '6px';
    return (
      <img
        src={wordSettings.photoDataUrl}
        alt={profile.fullName}
        className={`object-cover shrink-0 ${
          darkBg ? 'border-2 border-white/50 shadow-md' : 'border-2 border-[#e3d4d8] shadow-xs'
        }`}
        style={{
          width: `${photoDims.w}px`,
          height: `${photoDims.h}px`,
          borderRadius: radiusStyle,
          transform: photoMirror ? 'scaleX(-1)' : undefined,
        }}
      />
    );
  };

  const handleSignatureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      onNotify('Upload a PNG, JPG, or WebP signature image.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const maxW = 560;
        const maxH = 220;
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        // Preserve PNG transparency so signatures blend cleanly on A4 white paper
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/png');
        onWordSettingsChange({
          ...wordSettings,
          signatureDataUrl: dataUrl,
          signatureMode: 'image',
        });
        onNotify('Signature image added and saved across all documents.');
      };
      img.onerror = () => onNotify('Could not read signature image.', 'error');
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const renderSignatureVisual = () => {
    if (signatureMode === 'none') return null;
    if (signatureMode === 'image' && wordSettings.signatureDataUrl) {
      return (
        <img
          src={wordSettings.signatureDataUrl}
          alt="Uploaded handwritten signature"
          className="object-contain object-left my-1.5 block max-w-[200px]"
          style={{ height: `${sigDims.pxH}px` }}
        />
      );
    }
    return (
      <svg
        viewBox="0 0 210 52"
        className="my-1.5 block"
        style={{ height: `${sigDims.pxH}px`, width: `${Math.round(sigDims.pxH * 3.6)}px` }}
        aria-label="Handwritten signature"
      >
        <path
          d={SIGNATURE_SVG_PATH}
          fill="none"
          stroke={accentHex}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  const handleExportWord = async () => {
    setExportingWord(true);
    try {
      await exportDocumentToWord(docId, content, effectiveSettings, job, profile);
      onNotify(`Exported editable ${meta.docxFilename}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Word export failed.', 'error');
    } finally {
      setExportingWord(false);
    }
  };

  const handleExportPdfA = async () => {
    setExportingPdf(true);
    try {
      await exportDocumentToPdfA(docId, content, effectiveSettings, authorName, job, profile);
      onNotify(`Downloaded 1-page A4 PDF/A: ${meta.pdfFilename}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF/A export failed.', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleRunAts = () => {
    setAtsResults(runAtsCheck(docId, content, activeKeywords));
  };

  const insertAtCursor = (snippet: string) => {
    if (mode !== 'edit') setMode('edit');
    setTimeout(() => {
      const el = textareaRef.current;
      if (!el) {
        onContentChange(content + snippet);
        return;
      }
      const start = el.selectionStart ?? content.length;
      const end = el.selectionEnd ?? content.length;
      const next = content.slice(0, start) + snippet + content.slice(end);
      onContentChange(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + snippet.length;
        el.setSelectionRange(pos, pos);
      });
    }, 0);
  };

  const passedCount = atsResults ? atsResults.filter((r) => r.passed).length : 0;

  // True proportional A4 preview sizing (at 96 dpi, A4 = 794px x 1123px)
  // Scale body font down visually on screen so a full single-page CV reads like real A4, never A6.
  const cvBodyPx = Math.max(10.2, Math.min(12.2, wordSettings.sizePt * 1.1));
  const cvLineHeight =
    wordSettings.lineSpacing === 240
      ? 1.24
      : wordSettings.lineSpacing === 276
        ? 1.34
        : wordSettings.lineSpacing === 300
          ? 1.44
          : wordSettings.lineSpacing === 336
            ? 1.54
            : wordSettings.lineSpacing === 360
              ? 1.62
              : wordSettings.lineSpacing === 396
                ? 1.72
                : 1.82;
  const letterBodyPx = Math.max(11.5, Math.min(13.5, wordSettings.sizePt * 1.24));
  const letterLineHeight =
    wordSettings.lineSpacing === 240
      ? 1.34
      : wordSettings.lineSpacing === 276
        ? 1.48
        : wordSettings.lineSpacing === 300
          ? 1.6
          : wordSettings.lineSpacing === 336
            ? 1.7
            : wordSettings.lineSpacing === 360
              ? 1.78
              : wordSettings.lineSpacing === 396
                ? 1.88
                : 1.98;

  const cvPadClass =
    wordSettings.margins === 'narrow'
      ? 'px-7 py-6 md:px-9 md:py-7'
      : wordSettings.margins === 'wide'
        ? 'px-11 py-9 md:px-14 md:py-10'
        : 'px-8 py-7 md:px-11 md:py-8';

  const letterPadClass =
    wordSettings.margins === 'narrow'
      ? 'px-8 py-7 md:px-10 md:py-8'
      : wordSettings.margins === 'wide'
        ? 'px-12 py-10 md:px-16 md:py-12'
        : 'px-10 py-9 md:px-12 md:py-10';

  const styleVariant = activeTemplate.headerStyle;
  const isCenteredHeader = styleVariant === 'harvard';
  const showTopBar = styleVariant === 'topbar' || styleVariant === 'split' || styleVariant === 'din5008';
  const isDin = styleVariant === 'din5008';
  const isExecutive = styleVariant === 'executive' || styleVariant === 'editorial';

  const renderStyledPaper = () => {
    const renderText = (text: string) =>
      showHighlights && activeKeywords.length > 0
        ? highlightKeywordsInText(text, activeKeywords)
        : text;

    if (!meta.isCV) {
      const letter = parseCoverLetterParts(content, docId, job, profile);
      return (
        <article
          className={`print-only-sheet relative bg-white mx-auto ${
            wordSettings.pageSize === 'LETTER' ? 'max-w-[816px] min-h-[1056px]' : 'max-w-[794px] min-h-[1123px]'
          } text-[#1f2433] shadow-[0_14px_40px_-18px_rgba(38,14,22,0.28)] border border-[#e3d7da] flex flex-col`}
          style={{
            fontFamily: `${wordSettings.font}, ${activeTemplate.font}, Arial, sans-serif`,
            fontSize: `${letterBodyPx}px`,
            lineHeight: letterLineHeight,
            borderTop: showTopBar ? `6px solid ${accentHex}` : undefined,
          }}
        >
          {/* Subtle DIN 5008 folding & punch marks */}
          {isDin && (
            <div aria-hidden="true" className="pointer-events-none hidden sm:block">
              <span className="absolute left-0 top-[396px] w-2.5 border-t border-[#cbd5e1]" />
              <span className="absolute left-0 top-[561px] w-4 border-t border-[#cbd5e1]" />
              <span className="absolute left-0 top-[793px] w-2.5 border-t border-[#cbd5e1]" />
            </div>
          )}

          <div className={`${letterPadClass} print-sheet-inner flex-1 flex flex-col`}>
            {/* Top Heading: ANSCHREIBEN / COVER LETTER */}
            <div
              className={`pb-2.5 mb-5 ${isCenteredHeader ? 'text-center' : ''}`}
              style={{
                borderBottom: isExecutive
                  ? `3px double ${accentHex}`
                  : `1.5px solid ${accentHex}`,
              }}
            >
              <h2
                className="text-[20px] font-bold tracking-[0.04em]"
                style={{ color: accentHex }}
              >
                {letter.heading}
              </h2>
            </div>

            {/* Two-column Address Block (Left: Recipient | Right: Sender — NO LinkedIn, NO University) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-5 mb-6 border-b border-[#e5dde0] text-[12px] leading-[1.45]">
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6e5a60] mb-0.5">
                  {letter.recipientLabel}
                </div>
                <div className="font-semibold text-[#1f1619]">{letter.recipientCompany}</div>
                <div className="text-[#352a2e]">{letter.recipientDept}</div>
                <div className="text-[#66555a]">{letter.recipientAddress}</div>
              </div>
              <div className="sm:text-right">
                <div className="font-semibold text-[#1f1619]">{letter.senderName}</div>
                <div className="font-medium" style={{ color: accentHex }}>
                  {letter.senderDesignation}
                </div>
                <div className="text-[#66555a]">{letter.senderEmail}</div>
                <div className="text-[#66555a]">{letter.senderPhone}</div>
                <div className="text-[#66555a]">{letter.senderAddress}</div>
                <div className="text-[11px] text-[#7a686e] mt-1">{letter.dateText}</div>
              </div>
            </div>

            {/* Bold 11pt Subject Line */}
            <div className="text-[14.6px] font-bold text-[#1f1619] mb-4">{letter.subject}</div>

            {/* Salutation */}
            <p className="mb-3.5 text-[#1f1619]">{letter.salutation}</p>

            {/* 4-Paragraph Body */}
            <div className={`space-y-3.5 text-[#2c2225] flex-1 ${alignClass}`}>
              {letter.bodyParagraphs.map((para, idx) => (
                <p key={idx}>{renderText(para)}</p>
              ))}
            </div>

            {/* Closing + Signature (Uploaded image or Drawn vector) + Name */}
            <div className="mt-7">
              <p className="text-[#1f1619]">{letter.closing}</p>
              {renderSignatureVisual() || <div className="h-6" />}
              <p className="font-semibold text-[#1f1619]">{letter.signatureName}</p>
            </div>
          </div>
        </article>
      );
    }

    // ─── CV / RESUME (German DIN 5008 / International proportional single-page A4 sheet) ───
    // ─── CV / RESUME — 6 Genuinely Distinct Architectures ───
    const cvEyebrow = meta.language === 'de' ? 'LEBENSLAUF' : 'CURRICULUM VITAE';
    const cvData = parseStructuredCv(content);
    const sheetShellClass = `print-only-sheet bg-white mx-auto overflow-hidden ${
      wordSettings.pageSize === 'LETTER' ? 'max-w-[816px] min-h-[1056px]' : 'max-w-[794px] min-h-[1123px]'
    } text-[#1f2433] shadow-[0_14px_40px_-18px_rgba(38,14,22,0.28)] border border-[#e3d7da] flex flex-col`;
    const sheetStyle = {
      fontFamily: `${wordSettings.font}, ${activeTemplate.font}, Arial, sans-serif`,
      fontSize: `${cvBodyPx}px`,
      lineHeight: cvLineHeight,
    };

    const renderEntryBlock = (entry: (typeof cvData.experience)[number], key: number, compact = false) => (
      <div key={key} className={compact ? 'mb-2.5' : 'mb-3'}>
        <div className="flex items-baseline justify-between gap-3">
          <div className={`${compact ? 'text-[0.98em]' : 'text-[1.03em]'} font-bold text-[#111827] leading-snug`}>
            {entry.company || entry.role}
          </div>
          {entry.date && (
            <div
              className="text-[0.83em] font-semibold tabular-nums whitespace-nowrap shrink-0"
              style={{ color: accentHex }}
            >
              {entry.date}
            </div>
          )}
        </div>
        {entry.company && entry.role && (
          <div className="text-[0.91em] font-medium text-[#374151] mt-0.5 mb-1 leading-snug">
            {entry.role}
          </div>
        )}
        <div className="space-y-0.5">
          {entry.bullets.map((b, bi) => (
            <div key={bi} className={`flex gap-1.5 text-[0.9em] text-[#2b2225] ${alignClass}`}>
              <span className="shrink-0" style={{ color: accentHex }}>•</span>
              <span className="flex-1">{renderText(b)}</span>
            </div>
          ))}
        </div>
      </div>
    );

    const renderCvSigFooter = () =>
      showCvSignature && signatureMode !== 'none' ? (
        <div className="mt-auto pt-4">
          <div className="text-[0.86em] text-[#4b5563]">
            {formatPlaceAndDate(profile.city, meta.language === 'de')}
          </div>
          {renderSignatureVisual()}
          <div className="text-[0.88em] font-semibold text-[#111827]">{profile.fullName}</div>
        </div>
      ) : null;

    const sectionHeading = (title: string, extraCls = '') =>
      title ? (
        <h3
          className={`text-[0.92em] font-bold tracking-[0.07em] uppercase pb-0.5 mb-2 ${extraCls}`}
          style={{
            color: styleVariant === 'jake' ? '#111827' : accentHex,
            borderBottom: `1.25px solid ${accentHex}70`,
          }}
        >
          {title}
        </h3>
      ) : null;

    const isDe = meta.language === 'de';
    const contactHeading = isDe ? 'Kontakt' : 'Contact';

    // ── TEMPLATE 1: GERMAN STANDARD LEBENSLAUF (Traditional DIN · Tabular Left Date Column) ──
    if (layoutMode === 'de-standard') {
      return (
        <article className={sheetShellClass} style={{ ...sheetStyle, borderTop: `5px solid ${accentHex}` }}>
          <div className={`${cvPadClass} print-sheet-inner flex-1 flex flex-col gap-3`}>
            <header className="flex items-start justify-between gap-5 pb-3 border-b-2" style={{ borderColor: accentHex }}>
              <div className="min-w-0 flex-1">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#6b7280] mb-0.5">
                  {isDe ? 'LEBENSLAUF' : 'CURRICULUM VITAE'}
                </div>
                <div className="text-[1.85em] font-bold tracking-tight leading-tight" style={{ color: accentHex }}>
                  {cvData.name}
                </div>
                <div className="mt-1.5 space-y-0.5 text-[0.86em] text-[#374151]">
                  {cvData.contactLines.map((c, i) => <div key={i}>{c}</div>)}
                </div>
              </div>
              {renderProfilePhoto(false)}
            </header>

            {cvData.summaryLines.length > 0 && (
              <div>
                {sectionHeading(cvData.summaryHeading)}
                <p className={`text-[0.91em] text-[#2b2225] ${alignClass}`}>{renderText(cvData.summaryLines.join(' '))}</p>
              </div>
            )}

            {cvData.experience.length > 0 && (
              <div>
                {sectionHeading(cvData.expHeading)}
                <div className="space-y-2.5">
                  {cvData.experience.map((e, i) => (
                    <div key={i} className="grid grid-cols-12 gap-3 items-start">
                      <div className="col-span-3 text-[0.82em] font-semibold tabular-nums pt-0.5 pr-2 border-r text-[#4b5563]" style={{ borderColor: `${accentHex}35` }}>
                        {e.date}
                      </div>
                      <div className="col-span-9 min-w-0">
                        <div className="text-[0.95em] font-bold text-[#111827] leading-snug">{e.company}</div>
                        {e.role && <div className="text-[0.88em] font-medium italic text-[#374151] mb-0.5">{e.role}</div>}
                        {e.bullets.map((b, bi) => (
                          <div key={bi} className={`flex items-start gap-1.5 text-[0.88em] text-[#2b2225] ${alignClass}`}>
                            <span style={{ color: accentHex }}>•</span>
                            <span className="flex-1">{renderText(b)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cvData.education.length > 0 && (
              <div>
                {sectionHeading(cvData.eduHeading)}
                <div className="space-y-2">
                  {cvData.education.map((e, i) => (
                    <div key={i} className="grid grid-cols-12 gap-3 items-start">
                      <div className="col-span-3 text-[0.82em] font-semibold tabular-nums pt-0.5 pr-2 border-r text-[#4b5563]" style={{ borderColor: `${accentHex}35` }}>
                        {e.date}
                      </div>
                      <div className="col-span-9 min-w-0">
                        <div className="text-[0.95em] font-bold text-[#111827] leading-snug">{e.company}</div>
                        {e.role && <div className="text-[0.88em] font-medium italic text-[#374151] mb-0.5">{e.role}</div>}
                        {e.bullets.map((b, bi) => (
                          <div key={bi} className={`flex items-start gap-1.5 text-[0.88em] text-[#2b2225] ${alignClass}`}>
                            <span style={{ color: accentHex }}>•</span>
                            <span className="flex-1">{renderText(b)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cvData.skills.length > 0 && (
              <div>
                {sectionHeading(cvData.skillsHeading)}
                <div className="space-y-1">
                  {cvData.skills.map((s, i) => (
                    <div key={i} className="grid grid-cols-12 gap-3 text-[0.87em] leading-snug">
                      <div className="col-span-4 font-bold text-[#111827]">{s.label}</div>
                      <div className={`col-span-8 text-[#2b2225] ${alignClass}`}>{renderText(s.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cvData.languages && (
              <div>
                {sectionHeading(cvData.langHeading || (isDe ? 'Sprachen' : 'Languages'))}
                <div className="text-[0.89em] text-[#2b2225]">{cvData.languages}</div>
              </div>
            )}
            {renderCvSigFooter()}
          </div>
        </article>
      );
    }

    // ── TEMPLATE 2: MODERN EUROPEAN CV (Balanced 2-Column Soft Left Rail · Multinationals) ──
    if (layoutMode === 'modern-eu') {
      return (
        <article className={sheetShellClass} style={sheetStyle}>
          <div className="flex flex-1 flex-col sm:flex-row">
            <aside
              className="sm:w-[33%] shrink-0 px-6 py-7 flex flex-col gap-5 text-[#1f2433] border-r"
              style={{ backgroundColor: `${accentHex}10`, borderColor: `${accentHex}24` }}
            >
              {showPhoto && <div className="flex justify-center">{renderProfilePhoto(false)}</div>}
              <div>
                <div className="text-[9px] font-bold uppercase tracking-[0.18em] mb-1.5" style={{ color: accentHex }}>
                  {contactHeading}
                </div>
                <div className="space-y-1 text-[0.83em] text-[#374151] break-words">
                  {cvData.contactLines.map((c, i) => <div key={i}>{c}</div>)}
                </div>
              </div>
              {cvData.skills.length > 0 && (
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: accentHex }}>
                    {cvData.skillsHeading || (isDe ? 'Fachkenntnisse' : 'Skills')}
                  </div>
                  <div className="space-y-2 text-[0.81em] leading-snug">
                    {cvData.skills.map((s, i) => (
                      <div key={i} className="pb-1.5 border-b border-black/5 last:border-0">
                        {s.label && <div className="font-bold text-[#111827]">{s.label}</div>}
                        <div className="text-[#374151]">{renderText(s.value)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {cvData.languages && (
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color: accentHex }}>
                    {cvData.langHeading || (isDe ? 'Sprachen' : 'Languages')}
                  </div>
                  <div className="text-[0.83em] text-[#374151] leading-snug">{cvData.languages}</div>
                </div>
              )}
            </aside>
            <main className="flex-1 px-7 py-7 flex flex-col">
              <div className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#6b7280]">{cvEyebrow}</div>
              <div className="text-[1.82em] font-bold tracking-tight leading-tight pb-2 mb-3 border-b-2" style={{ color: accentHex, borderColor: accentHex }}>
                {cvData.name}
              </div>
              {cvData.summaryLines.length > 0 && (
                <div className="mb-3.5">
                  {sectionHeading(cvData.summaryHeading)}
                  {cvData.summaryLines.map((p, i) => (
                    <p key={i} className={`text-[0.91em] text-[#2b2225] ${alignClass}`}>{renderText(p)}</p>
                  ))}
                </div>
              )}
              {cvData.experience.length > 0 && (
                <div className="mb-3">
                  {sectionHeading(cvData.expHeading)}
                  {cvData.experience.map((e, i) => renderEntryBlock(e, i, true))}
                </div>
              )}
              {cvData.education.length > 0 && (
                <div>
                  {sectionHeading(cvData.eduHeading)}
                  {cvData.education.map((e, i) => renderEntryBlock(e, i, true))}
                </div>
              )}
              {renderCvSigFooter()}
            </main>
          </div>
        </article>
      );
    }

    // ── TEMPLATE 4: TECHNICAL ENGINEERING RESUME (Polymer, Testing & Standards Matrix Upfront) ──
    if (layoutMode === 'tech-eng') {
      return (
        <article className={sheetShellClass} style={{ ...sheetStyle, borderTop: `6px solid ${accentHex}` }}>
          <div className={`${cvPadClass} print-sheet-inner flex-1 flex flex-col gap-3`}>
            <header className="flex items-start justify-between gap-4 pb-2.5 border-b border-[#d7cdd0]">
              <div className="min-w-0 flex-1">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.18em]" style={{ color: accentHex }}>
                  {isDe ? 'TECHNISCHER LEBENSLAUF · WERKSTOFF- & FERTIGUNGSINGENIEUR' : 'TECHNICAL ENGINEERING RESUME · MATERIALS & MANUFACTURING'}
                </div>
                <div className="text-[1.82em] font-bold tracking-tight text-[#111827] leading-tight mt-0.5">{cvData.name}</div>
                <div className="text-[0.83em] text-[#4b5563] mt-0.5">{cvData.contactLines.join(' · ')}</div>
              </div>
              {renderProfilePhoto(false)}
            </header>

            {cvData.summaryLines.length > 0 && (
              <div className="px-3.5 py-2.5 rounded border-l-4" style={{ backgroundColor: `${accentHex}0A`, borderColor: accentHex }}>
                <div className="text-[0.76em] font-bold uppercase tracking-[0.14em] mb-0.5" style={{ color: accentHex }}>
                  {cvData.summaryHeading || (isDe ? 'Kurzprofil' : 'Engineering Profile')}
                </div>
                <p className={`text-[0.89em] text-[#2b2225] leading-snug ${alignClass}`}>{renderText(cvData.summaryLines.join(' '))}</p>
              </div>
            )}

            {cvData.skills.length > 0 && (
              <div>
                {sectionHeading(isDe ? 'Technische Kompetenzen, Standards & Software' : 'Technical Competencies, Standards & Software')}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cvData.skills.map((s, i) => (
                    <div key={i} className="p-2 rounded border" style={{ borderColor: `${accentHex}28`, backgroundColor: `${accentHex}06` }}>
                      {s.label && <div className="text-[0.79em] font-bold uppercase tracking-wide" style={{ color: accentHex }}>{s.label}</div>}
                      <div className="text-[0.82em] text-[#241d1f] leading-snug mt-0.5">{renderText(s.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cvData.experience.length > 0 && (
              <div>
                {sectionHeading(cvData.expHeading)}
                {cvData.experience.map((e, i) => renderEntryBlock(e, i, true))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                {sectionHeading(cvData.eduHeading)}
                {cvData.education.map((e, i) => renderEntryBlock(e, i, true))}
              </div>
              {cvData.languages && (
                <div className="sm:col-span-4">
                  {sectionHeading(cvData.langHeading || (isDe ? 'Sprachen' : 'Languages'))}
                  <div className="text-[0.86em] text-[#2b2225] leading-snug">{cvData.languages}</div>
                </div>
              )}
            </div>
            {renderCvSigFooter()}
          </div>
        </article>
      );
    }

    // ── TEMPLATE 5: MODERN PROFESSIONAL EXECUTIVE-STYLE RESUME (Refined Editorial Minimal) ──
    if (layoutMode === 'exec-modern') {
      return (
        <article className={sheetShellClass} style={{ ...sheetStyle, fontFamily: `'Georgia', 'Cambria', serif` }}>
          <div className={`${cvPadClass} print-sheet-inner flex-1 flex flex-col gap-3.5`}>
            <header className="text-center pb-3" style={{ borderBottom: `3px double ${accentHex}` }}>
              <div className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#6b7280] mb-1">
                {isDe ? 'LEBENSLAUF · INGENIEURWESEN' : 'EXECUTIVE ENGINEERING PROFILE'}
              </div>
              <div className="text-[2em] font-bold tracking-tight" style={{ color: accentHex }}>{cvData.name}</div>
              <div className="text-[0.85em] text-[#4b5563] mt-1 tracking-wide">{cvData.contactLines.join('  |  ')}</div>
            </header>

            {cvData.summaryLines.length > 0 && (
              <div className="px-4 py-2.5 text-center border-b border-[#e5dfe1]">
                <p className="text-[0.92em] text-[#2b2225] italic leading-relaxed">{renderText(cvData.summaryLines.join(' '))}</p>
              </div>
            )}

            {cvData.skills.length > 0 && (
              <div>
                <h3 className="text-[0.86em] font-bold uppercase tracking-[0.2em] text-center mb-2" style={{ color: accentHex }}>
                  {isDe ? 'Kernkompetenzen' : 'Core Competencies'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[0.84em]">
                  {cvData.skills.map((s, i) => (
                    <div key={i} className="leading-snug pb-1 border-b border-black/5">
                      <span className="font-bold text-[#111827]">{s.label}: </span>
                      <span className="text-[#374151]">{renderText(s.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cvData.experience.length > 0 && (
              <div>
                <h3 className="text-[0.86em] font-bold uppercase tracking-[0.2em] pb-1 mb-2 border-b" style={{ color: accentHex, borderColor: `${accentHex}50` }}>
                  {cvData.expHeading}
                </h3>
                {cvData.experience.map((e, i) => renderEntryBlock(e, i, false))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1">
              <div className="sm:col-span-8">
                <h3 className="text-[0.86em] font-bold uppercase tracking-[0.2em] pb-1 mb-2 border-b" style={{ color: accentHex, borderColor: `${accentHex}50` }}>
                  {cvData.eduHeading}
                </h3>
                {cvData.education.map((e, i) => renderEntryBlock(e, i, true))}
              </div>
              {cvData.languages && (
                <div className="sm:col-span-4">
                  <h3 className="text-[0.86em] font-bold uppercase tracking-[0.2em] pb-1 mb-2 border-b" style={{ color: accentHex, borderColor: `${accentHex}50` }}>
                    {cvData.langHeading || (isDe ? 'Sprachen' : 'Languages')}
                  </h3>
                  <div className="text-[0.86em] text-[#2b2225] leading-relaxed">{cvData.languages}</div>
                </div>
              )}
            </div>
            {renderCvSigFooter()}
          </div>
        </article>
      );
    }

    // ── TEMPLATE 3: ATS-OPTIMIZED ENGINEERING RESUME (Strict Single-Column Pure Parser · Zero Graphics/Tables) ──
    const kinds = classifyCvLines(lines);
    let lastContactIdx = -1;
    for (let i = 0; i < kinds.length; i++) {
      if (kinds[i] === 'contact') lastContactIdx = i;
      else if (kinds[i] === 'heading') break;
    }

    return (
      <article
        className={sheetShellClass}
        style={{
          ...sheetStyle,
          borderTop: showTopBar ? `5px solid ${accentHex}` : undefined,
        }}
      >
        <div className={`${cvPadClass} print-sheet-inner flex-1 flex flex-col`}>
          <div className="flex items-start justify-between gap-4 mb-1">
            <div className={`min-w-0 flex-1 ${isCenteredHeader ? 'text-center' : ''}`}>
              <div className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#6b7280] mb-0.5">
                {cvEyebrow}
              </div>
              {lines.map((rawLine, idx) => {
                const t = rawLine.trim();
                const kind = kinds[idx];
                if (kind === 'name') {
                  return (
                    <div
                      key={idx}
                      className="text-[1.75em] font-bold tracking-tight pb-0.5"
                      style={{
                        color: styleVariant === 'jake' ? '#111827' : accentHex,
                        borderBottom: isExecutive ? `3px double ${accentHex}` : undefined,
                      }}
                    >
                      {t}
                    </div>
                  );
                }
                if (kind === 'contact' && idx <= lastContactIdx) {
                  return (
                    <div
                      key={idx}
                      className={`text-[0.87em] text-[#4b5563] ${idx === lastContactIdx ? 'pb-1' : 'leading-snug'}`}
                    >
                      {t}
                    </div>
                  );
                }
                return null;
              })}
            </div>
            {renderProfilePhoto(false)}
          </div>
          <div className="mb-1.5" style={{ borderBottom: `1px solid ${accentHex}35` }} />

          {lines.map((rawLine, idx) => {
            const t = rawLine.trim();
            const kind = kinds[idx];
            if (kind === 'name' || (kind === 'contact' && idx <= lastContactIdx)) return null;
            if (kind === 'blank') return <div key={idx} className="h-1.5" />;

            if (kind === 'heading') {
              return (
                <h3
                  key={idx}
                  className={`text-[0.94em] font-bold tracking-[0.06em] uppercase mt-3.5 mb-1.5 pb-0.5 ${
                    styleVariant === 'minimal' ? 'tracking-[0.1em]' : ''
                  }`}
                  style={{
                    color: styleVariant === 'jake' ? '#111827' : accentHex,
                    borderBottom:
                      styleVariant === 'jake'
                        ? '1.25px solid #1f2937'
                        : styleVariant === 'executive'
                          ? `1.5px solid ${accentHex}`
                          : `1px solid ${accentHex}60`,
                  }}
                >
                  {t}
                </h3>
              );
            }

            if (kind === 'entryCompanyRow') {
              const piped = splitPipeLine(t);
              const comp = piped ? (piped.middle ? `${piped.left} · ${piped.middle}` : piped.left) : t;
              const date = piped?.right || '';
              return (
                <div key={idx} className="flex flex-wrap items-baseline justify-between gap-x-4 mt-2.5">
                  <div className="text-[1.06em] font-bold text-[#111827] leading-snug">{comp}</div>
                  {date && (
                    <div
                      className="text-[0.87em] font-semibold tabular-nums whitespace-nowrap shrink-0"
                      style={{ color: accentHex }}
                    >
                      {date}
                    </div>
                  )}
                </div>
              );
            }

            if (kind === 'entryRole') {
              return (
                <div key={idx} className="text-[0.94em] font-medium text-[#374151] mt-0.5 mb-1 leading-snug">
                  {t}
                </div>
              );
            }

            if (kind === 'entryTitle') {
              return (
                <div key={idx} className="text-[1.08em] font-bold text-[#111827] mt-2.5 leading-snug">
                  {t}
                </div>
              );
            }

            if (kind === 'entryOrg') {
              return (
                <div key={idx} className="text-[0.92em] text-[#374151] mt-0.5 leading-snug">
                  {t}
                </div>
              );
            }

            if (kind === 'entryDate') {
              return (
                <div
                  key={idx}
                  className="text-[0.86em] font-semibold tabular-nums mt-0.5 mb-1.5 text-left"
                  style={{ color: accentHex }}
                >
                  {t}
                </div>
              );
            }

            if (kind === 'skill') {
              const skillRow = splitSkillLabel(t);
              if (skillRow) {
                return (
                  <p key={idx} className={`text-[0.93em] mb-1.5 text-[#2b2225] leading-snug ${alignClass}`}>
                    <strong className="font-bold text-[#111827]">{skillRow.label}: </strong>
                    {renderText(skillRow.value)}
                  </p>
                );
              }
            }

            if (kind === 'bullet') {
              return (
                <div key={idx} className={`flex gap-2 text-[0.93em] mb-0.5 pl-1 ${alignClass}`}>
                  <span className="shrink-0" style={{ color: accentHex }}>•</span>
                  <span className="flex-1 text-[#2b2225]">{renderText(t.replace(/^[-•▪●*]\s*/, ''))}</span>
                </div>
              );
            }

            return (
              <p key={idx} className={`text-[0.94em] mb-0.5 text-[#2b2225] ${alignClass}`}>
                {renderText(t)}
              </p>
            );
          })}

          {renderCvSigFooter()}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9b1c31] mb-1">{meta.eyebrow}</p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[#211519]">
            {meta.label}
          </h1>
          <p className="text-sm text-[#685057] mt-1">
            {meta.subtitle}
            <span className="ml-2 font-mono tabular-nums text-xs text-[#473339]">
              · {words} words · {textAlign.charAt(0).toUpperCase() + textAlign.slice(1)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetStarter}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#473339] bg-white/85 border border-[#dcc6cc] hover:bg-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Starter draft
          </button>
          <button
            type="button"
            onClick={() => onNotify(`${meta.shortLabel} saved on this device.`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#473339] bg-white/85 border border-[#dcc6cc] hover:bg-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
          <button
            type="button"
            disabled={exportingPdf}
            onClick={handleExportPdfA}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exportingPdf ? 'Building PDF/A…' : 'Download PDF/A'}
          </button>
          <button
            type="button"
            disabled={exportingWord}
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#211519] bg-[#f4e6e9] hover:bg-[#ecd7dc] disabled:opacity-60 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingWord ? 'Exporting…' : 'Word (.docx)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#211519] bg-white/85 border border-[#dcc6cc] hover:bg-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print A4
          </button>
        </div>
      </div>

      {/* Document Studio Surface */}
      <section className="glass-panel rounded-xl overflow-hidden print-container">
        {/* Primary Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#ebdadd]">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-xs font-medium text-[#4e383f]">
              Template
              <select
                value={activeTemplate.id}
                onChange={(e) => {
                  const nextId = e.target.value;
                  onTemplateChange(nextId);
                  const chosen = templates.find((t) => t.id === nextId);
                  if (chosen) {
                    onWordSettingsChange({
                      ...wordSettings,
                      font: chosen.font as WordExportSettings['font'],
                      accentHex: chosen.accent.replace('#', ''),
                    });
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[#211519] bg-white border border-[#d8bec5] rounded-md"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.origin})
                  </option>
                ))}
              </select>
            </label>

            {/* Left / Center / Right / Justify alignment toggle */}
            <div
              className="inline-flex items-center gap-0.5 p-0.5 bg-[#f2e4e7] border border-[#e2cdd2] rounded-md"
              role="group"
              aria-label="Text alignment"
            >
              {(
                [
                  { id: 'left', label: 'Left', Icon: AlignLeft },
                  { id: 'center', label: 'Center', Icon: AlignCenter },
                  { id: 'right', label: 'Right', Icon: AlignRight },
                  { id: 'justify', label: 'Justify', Icon: AlignJustify },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onWordSettingsChange({ ...wordSettings, textAlign: id })}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    textAlign === id
                      ? 'bg-white text-[#7d1527] shadow-xs'
                      : 'text-[#6a5057] hover:text-[#211519]'
                  }`}
                  title={`${label} align body text`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowLayoutControls((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLayoutControls
                  ? 'bg-[#f4e6e9] border-[#dbb9c2] text-[#7d1527]'
                  : 'bg-white border-[#d8bec5] text-[#4e383f] hover:bg-[#faf2f4]'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              Font & layout
            </button>

            {activeKeywords.length > 0 && mode === 'preview' && (
              <button
                type="button"
                onClick={() => setShowHighlights((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showHighlights
                    ? 'bg-[#fef9c3] border-[#fde047] text-[#713f12]'
                    : 'bg-white border-[#d8bec5] text-[#4e383f] hover:bg-[#faf2f4]'
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" />
                {showHighlights ? 'Highlights on' : 'Highlights off'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#f2e4e7] rounded-md">
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'preview'
                  ? 'bg-white text-[#211519] shadow-xs'
                  : 'text-[#685057] hover:text-[#211519]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              A4 Preview
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'edit'
                  ? 'bg-white text-[#211519] shadow-xs'
                  : 'text-[#685057] hover:text-[#211519]'
              }`}
            >
              <FileEdit className="w-3.5 h-3.5" />
              Edit body
            </button>
          </div>
        </div>

        {/* Inline Typography & Export Controls */}
        {showLayoutControls && (
          <div className="no-print px-5 py-3 bg-[#faf3f5]/80 border-b border-[#ebdadd] flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Font family</span>
              <select
                value={wordSettings.font}
                onChange={(e) =>
                  onWordSettingsChange({ ...wordSettings, font: e.target.value as WordExportSettings['font'] })
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                {(
                  [
                    'Aptos',
                    'Calibri',
                    'Calibri Light',
                    'Arial',
                    'Helvetica',
                    'Segoe UI',
                    'Verdana',
                    'Tahoma',
                    'Cambria',
                    'Georgia',
                    'Garamond',
                    'Times New Roman',
                  ] as const
                ).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Body size</span>
              <select
                value={wordSettings.sizePt}
                onChange={(e) =>
                  onWordSettingsChange({ ...wordSettings, sizePt: Number(e.target.value) as WordExportSettings['sizePt'] })
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                <option value={9.5}>9.5 pt</option>
                <option value={10}>10 pt</option>
                <option value={10.5}>10.5 pt</option>
                <option value={11}>11 pt</option>
                <option value={11.5}>11.5 pt</option>
                <option value={12}>12 pt</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Line spacing</span>
              <select
                value={wordSettings.lineSpacing}
                onChange={(e) =>
                  onWordSettingsChange({
                    ...wordSettings,
                    lineSpacing: Number(e.target.value) as WordExportSettings['lineSpacing'],
                  })
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                <option value={240}>Compact (1.0×)</option>
                <option value={276}>Standard (1.15×)</option>
                <option value={300}>Balanced (1.25×)</option>
                <option value={336}>Relaxed (1.4×)</option>
                <option value={360}>Airy (1.5×)</option>
                <option value={396}>Spacious (1.65×)</option>
                <option value={420}>Open (1.75×)</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Margins</span>
              <select
                value={wordSettings.margins}
                onChange={(e) =>
                  onWordSettingsChange({ ...wordSettings, margins: e.target.value as WordExportSettings['margins'] })
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                <option value="narrow">Narrow (best fit)</option>
                <option value="normal">Normal</option>
                <option value="wide">Wide</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Page size</span>
              <select
                value={wordSettings.pageSize}
                onChange={(e) =>
                  onWordSettingsChange({ ...wordSettings, pageSize: e.target.value as WordExportSettings['pageSize'] })
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="LETTER">US Letter</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-[11px] font-medium text-[#685057] mb-1">Heading color</span>
              <select
                value={effectiveSettings.accentHex}
                onChange={(e) => onWordSettingsChange({ ...wordSettings, accentHex: e.target.value })}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#d8bec5] rounded-md"
              >
                {WORD_HEADING_COLORS.map((c) => (
                  <option key={c.hex} value={c.hex}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => insertAtCursor('\n• ')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#473339] bg-white border border-[#d8bec5] hover:bg-[#f4e6e9] rounded-md cursor-pointer"
                title="Insert bullet point"
              >
                <List className="w-3.5 h-3.5" />
                Add bullet
              </button>
              {meta.isCV && (
                <button
                  type="button"
                  onClick={() =>
                    insertAtCursor(
                      meta.language === 'de' ? '\n\nPROJEKTE\n• ' : '\n\nKEY PROJECTS\n• '
                    )
                  }
                  className="px-2.5 py-1.5 text-xs font-medium text-[#473339] bg-white border border-[#d8bec5] hover:bg-[#f4e6e9] rounded-md cursor-pointer"
                >
                  Add section
                </button>
              )}
            </div>

            {/* Signature Image Upload & Controls */}
            <div className="w-full pt-3 mt-1 border-t border-[#ebdadd] flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#4e383f]">
                <PenLine className="w-3.5 h-3.5 text-[#9b1c31]" />
                Signature
              </div>

              <input
                ref={sigFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleSignatureFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => sigFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {wordSettings.signatureDataUrl ? 'Replace image' : 'Upload signature image'}
              </button>

              <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#f2e4e7] border border-[#e2cdd2] rounded-md">
                {(['image', 'drawn', 'none'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={m === 'image' && !wordSettings.signatureDataUrl}
                    onClick={() => onWordSettingsChange({ ...wordSettings, signatureMode: m })}
                    className={`px-2 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      signatureMode === m
                        ? 'bg-white text-[#7d1527] shadow-xs'
                        : 'text-[#685057] hover:text-[#211519]'
                    }`}
                  >
                    {m === 'image' ? 'Image' : m === 'drawn' ? 'Drawn' : 'None'}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-1.5 text-xs text-[#685057]">
                Size
                <select
                  value={signatureSize}
                  onChange={(e) =>
                    onWordSettingsChange({
                      ...wordSettings,
                      signatureSize: e.target.value as 'sm' | 'md' | 'lg',
                    })
                  }
                  className="px-2 py-1 text-xs bg-white border border-[#d8bec5] rounded-md text-[#211519]"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-[#4e383f] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showCvSignature}
                  onChange={(e) =>
                    onWordSettingsChange({ ...wordSettings, showCvSignature: e.target.checked })
                  }
                  className="accent-[#9b1c31]"
                />
                Sign CV (with place &amp; date)
              </label>

              {wordSettings.signatureDataUrl && (
                <div className="flex items-center gap-2 ml-auto">
                  <img
                    src={wordSettings.signatureDataUrl}
                    alt="Signature preview"
                    className="h-7 max-w-[110px] object-contain bg-white border border-[#e3d2d7] rounded px-1"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onWordSettingsChange({
                        ...wordSettings,
                        signatureDataUrl: undefined,
                        signatureMode: 'drawn',
                      });
                      onNotify('Uploaded signature removed.');
                    }}
                    className="p-1.5 text-[#7d626a] hover:text-[#9b1c31] rounded-md cursor-pointer"
                    title="Remove uploaded signature"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Profile Photo Upload + Shape + Mirror Controls (CV only) */}
            {meta.isCV && (
              <div className="w-full pt-3 mt-1 border-t border-[#ebdadd] flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#4e383f]">
                  <Camera className="w-3.5 h-3.5 text-[#9b1c31]" />
                  Photo
                </div>

                <input
                  ref={photoFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => photoFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#211519] bg-white border border-[#d8bec5] hover:bg-[#f4e6e9] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {wordSettings.photoDataUrl ? 'Replace photo' : 'Upload photo'}
                </button>

                <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#f2e4e7] border border-[#e2cdd2] rounded-md">
                  {(['circle', 'square', 'rectangle', 'oval'] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => onWordSettingsChange({ ...wordSettings, photoShape: shape })}
                      className={`px-2 py-1 text-xs font-medium rounded-sm capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        photoShape === shape
                          ? 'bg-white text-[#7d1527] shadow-xs'
                          : 'text-[#685057] hover:text-[#211519]'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onWordSettingsChange({ ...wordSettings, photoMirror: !photoMirror })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    photoMirror
                      ? 'bg-[#9b1c31] border-[#9b1c31] text-white'
                      : 'bg-white border-[#d8bec5] text-[#4e383f] hover:bg-[#f4e6e9]'
                  }`}
                  title="Mirror (horizontally flip) profile photo"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  Mirror
                </button>

                <select
                  value={photoSize}
                  onChange={(e) =>
                    onWordSettingsChange({ ...wordSettings, photoSize: e.target.value as 'sm' | 'md' | 'lg' })
                  }
                  className="px-2 py-1 text-xs bg-white border border-[#d8bec5] rounded-md text-[#211519]"
                  aria-label="Photo size"
                >
                  <option value="sm">Small</option>
                  <option value="md">Medium</option>
                  <option value="lg">Large</option>
                </select>

                {wordSettings.photoDataUrl && (
                  <div className="flex items-center gap-2 ml-auto">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#4e383f] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wordSettings.showPhoto !== false}
                        onChange={(e) => onWordSettingsChange({ ...wordSettings, showPhoto: e.target.checked })}
                        className="accent-[#9b1c31]"
                      />
                      Show
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        onWordSettingsChange({ ...wordSettings, photoDataUrl: undefined, showPhoto: false });
                        onNotify('Profile photo removed.');
                      }}
                      className="p-1.5 text-[#7d626a] hover:text-[#9b1c31] rounded-md cursor-pointer"
                      title="Remove photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 5 German & European Engineering Resume Templates Gallery (CV only) */}
            {meta.isCV && (
              <div className="w-full pt-3 mt-1 border-t border-[#ebdadd]">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <div className="text-[11px] font-medium text-[#685057]">
                    5 German &amp; European engineering resume templates (works in both German &amp; English)
                  </div>
                  <span className="text-[10.5px] text-[#8d7078]">
                    Active: {activeTemplate.name}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {templates.map((t) => {
                    const selected = t.id === activeTemplate.id;
                    const modeKey = t.layoutMode || 'de-standard';
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onTemplateChange(t.id);
                          onWordSettingsChange({
                            ...wordSettings,
                            font: t.font as WordExportSettings['font'],
                            accentHex: t.accent.replace('#', ''),
                          });
                        }}
                        className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-white border-[#9b1c31] shadow-sm ring-1 ring-[#9b1c31]/30'
                            : 'bg-white/70 border-[#e2cdd2] hover:bg-white'
                        }`}
                      >
                        {/* Mini wireframe preview matching actual layout */}
                        <div className="h-11 rounded border border-black/10 bg-white overflow-hidden flex mb-2">
                          {modeKey === 'de-standard' && (
                            <div className="flex-1 p-1.5 flex flex-col gap-1" style={{ borderTop: `3px solid ${t.accent}` }}>
                              <div className="flex justify-between items-center">
                                <div className="h-1.5 rounded-full w-2/3" style={{ backgroundColor: t.accent }} />
                                <div className="w-2.5 h-3 rounded-[1px] bg-slate-300" />
                              </div>
                              <div className="grid grid-cols-4 gap-1 flex-1">
                                <div className="bg-slate-200/80 rounded-[1px]" />
                                <div className="col-span-3 space-y-0.5">
                                  <div className="h-1 rounded-full bg-slate-300 w-full" />
                                  <div className="h-1 rounded-full bg-slate-200 w-5/6" />
                                </div>
                              </div>
                            </div>
                          )}
                          {modeKey === 'modern-eu' && (
                            <>
                              <div className="w-[33%] h-full" style={{ backgroundColor: `${t.accent}30` }} />
                              <div className="flex-1 p-1.5 space-y-1">
                                <div className="h-1.5 rounded-full w-3/4" style={{ backgroundColor: t.accent }} />
                                <div className="h-1 rounded-full bg-slate-200 w-full" />
                                <div className="h-1 rounded-full bg-slate-200 w-5/6" />
                              </div>
                            </>
                          )}
                          {modeKey === 'ats-eng' && (
                            <div className="flex-1 p-1.5 space-y-1">
                              <div className="h-1.5 rounded-full w-1/2" style={{ backgroundColor: t.accent }} />
                              <div className="h-[1px] w-full bg-slate-300" />
                              <div className="h-1 rounded-full bg-slate-200 w-full" />
                              <div className="h-1 rounded-full bg-slate-200 w-5/6" />
                              <div className="h-1 rounded-full bg-slate-200 w-4/5" />
                            </div>
                          )}
                          {modeKey === 'tech-eng' && (
                            <div className="flex-1 p-1.5 flex flex-col gap-1" style={{ borderTop: `3px solid ${t.accent}` }}>
                              <div className="h-1.5 rounded-full w-2/3" style={{ backgroundColor: t.accent }} />
                              <div className="grid grid-cols-2 gap-1 h-3">
                                <div className="rounded-[2px]" style={{ backgroundColor: `${t.accent}28` }} />
                                <div className="rounded-[2px]" style={{ backgroundColor: `${t.accent}28` }} />
                              </div>
                              <div className="h-1 rounded-full bg-slate-200 w-full" />
                            </div>
                          )}
                          {modeKey === 'exec-modern' && (
                            <div className="flex-1 p-1.5 flex flex-col items-center gap-1">
                              <div className="h-1.5 rounded-full w-1/2" style={{ backgroundColor: t.accent }} />
                              <div className="h-[2px] w-full border-y" style={{ borderColor: t.accent }} />
                              <div className="grid grid-cols-2 gap-1 w-full">
                                <div className="h-1 rounded-full bg-slate-200" />
                                <div className="h-1 rounded-full bg-slate-200" />
                              </div>
                              <div className="h-1 rounded-full bg-slate-200 w-full" />
                            </div>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-[#211519] leading-tight">{t.name}</div>
                        <div className="text-[9.5px] text-[#7d626a] mt-0.5 leading-tight">{t.idealFor || t.origin}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Paper Workspace */}
        <div className="bg-[#ece1e4]/75 p-4 md:p-8 print-container overflow-x-auto">
          {mode === 'preview' ? (
            renderStyledPaper()
          ) : (
            <div className="max-w-[794px] mx-auto">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => onContentChange(e.target.value)}
                rows={32}
                spellCheck
                className={`paper-editor w-full px-8 py-7 md:px-10 md:py-8 bg-white text-[#211519] border border-[#d8bec5] shadow-sm resize-y ${alignClass}`}
                style={{
                  fontFamily: `${wordSettings.font}, monospace`,
                  fontSize: `${meta.isCV ? cvBodyPx : letterBodyPx}px`,
                  lineHeight: meta.isCV ? cvLineHeight : letterLineHeight,
                }}
              />
              <p className="text-xs text-[#685057] mt-2">
                Edits save automatically. Switch to A4 Preview to inspect spacing, justification, and highlighted woven keywords before printing or downloading PDF/A.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Keyword Integration Map */}
      {keywordPlacements.length > 0 && (
        <section className="no-print glass-panel rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#ebdadd]">
            <div>
              <h2 className="text-base font-semibold text-[#211519]">
                Where keywords were woven in ({keywordPlacements.length})
              </h2>
              <p className="text-xs text-[#685057] mt-0.5">
                Each job keyword was combined naturally into an extended sentence from your master profile rather than pasted raw.
              </p>
            </div>
            <span className="text-xs text-[#7d626a]">Highlighted in preview</span>
          </div>

          <div className="divide-y divide-[#f2e6e9] mt-2">
            {keywordPlacements.map((item, idx) => (
              <div key={`${item.keyword}-${idx}`} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4">
                <div className="md:col-span-3">
                  <div className="text-sm font-semibold text-[#211519]">{item.keyword}</div>
                  <div className="text-xs text-[#7d626a] mt-0.5">{item.section}</div>
                </div>
                <p className="md:col-span-9 text-sm text-[#473339] leading-relaxed">
                  {highlightKeywordsInText(item.excerpt, [item.keyword])}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ATS readiness check */}
      <section className="no-print glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#9b1c31]" />
            <h2 className="text-base font-semibold text-[#211519]">ATS layout & readiness check</h2>
          </div>
          <button
            type="button"
            onClick={handleRunAts}
            className="px-3.5 py-2 text-xs font-medium text-[#211519] bg-[#f4e6e9] hover:bg-[#ecd7dc] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Check document
          </button>
        </div>

        {!atsResults ? (
          <p className="text-xs text-[#7d626a] mt-3">
            Run a layout and keyword coverage check for standard headings, single-column readability, contact details, and woven keywords.
          </p>
        ) : (
          <div className="mt-4 pt-4 border-t border-[#ebdadd]">
            <p className="text-sm font-semibold text-[#211519] mb-3">
              {passedCount}/{atsResults.length} ATS layout checks passed
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              {atsResults.map((item) => (
                <li
                  key={item.label}
                  className={`flex items-center gap-2 ${
                    item.passed ? 'text-[#15803d]' : 'text-[#b45309]'
                  }`}
                >
                  {item.passed ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="text-[#473339]">{item.label}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-[#7d626a] mt-4">
              PDF/A downloads preserve selectable text and single-column reading order for ATS parsing.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
