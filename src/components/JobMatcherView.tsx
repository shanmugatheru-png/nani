import { useMemo } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  FileCheck2,
  Globe,
  Languages,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { JobData, MasterProfile } from '../types';
import { analyzeJobDescription } from '../utils/jdAnalyzer';

interface JobMatcherViewProps {
  job: JobData;
  profile: MasterProfile;
  onJobChange: (next: JobData) => void;
  onFetchJobUrl: (url: string) => Promise<void>;
  onGenerateLanguage: (language: 'de' | 'en', keywords: string[]) => Promise<void>;
  onSaveToTracker: () => void;
  onApplyRecommendedTemplate: (templateId: string) => void;
  fetchingJob: boolean;
  generatingLang: 'de' | 'en' | null;
  statusNote: { text: string; isError: boolean } | null;
  activeProviderLabel: string;
}

export function JobMatcherView({
  job,
  profile,
  onJobChange,
  onFetchJobUrl,
  onGenerateLanguage,
  onSaveToTracker,
  onApplyRecommendedTemplate,
  fetchingJob,
  generatingLang,
  statusNote,
  activeProviderLabel,
}: JobMatcherViewProps) {
  // Automatically runs whenever the user pastes or edits a job description
  const analysis = useMemo(
    () => analyzeJobDescription(job, profile),
    [job.role, job.company, job.location, job.description, profile]
  );

  const activeKeywords = analysis ? analysis.matchedKeywords : [];
  const busy = generatingLang !== null;

  const scoreTone = !analysis
    ? '#9b1c31'
    : analysis.overallScore >= 80
      ? '#15803d'
      : analysis.overallScore >= 62
        ? '#1d4ed8'
        : analysis.overallScore >= 42
          ? '#b45309'
          : '#9b1c31';

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = analysis
    ? ringCircumference * (1 - analysis.overallScore / 100)
    : ringCircumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9b1c31] mb-1">Automatic ATS workflow</p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[#211519]">
            Job description analyzer &amp; matcher
          </h1>
          <p className="text-sm text-[#685057] mt-1">
            Paste any German or English job description to automatically run ATS scoring, keyword gap analysis, template matching, and document optimization.
          </p>
        </div>
        <span className="text-xs text-[#685057]">AI provider: {activeProviderLabel}</span>
      </div>

      {/* Step 1 */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#211519]">01. Fetch job posting (optional)</h2>
          <span className="text-xs text-[#7d626a]">Public job listing URL</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <Globe className="w-4 h-4 text-[#967981] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              value={job.url}
              onChange={(e) => onJobChange({ ...job, url: e.target.value, careerLink: e.target.value })}
              placeholder="https://careers.company.com/jobs/polymer-engineer"
              className="w-full pl-9 pr-3 py-2 text-sm text-[#211519] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </div>
          <button
            type="button"
            disabled={fetchingJob}
            onClick={() => onFetchJobUrl(job.url)}
            className="px-4 py-2 text-sm font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {fetchingJob ? 'Fetching…' : 'Fetch job details'}
          </button>
        </div>

        <p className="text-xs text-[#7d626a] mt-2">
          Or paste the job description directly below — analysis starts automatically the moment text is pasted.
        </p>

        {statusNote && (
          <div
            className={`mt-4 px-4 py-3 text-sm rounded-md border ${
              statusNote.isError
                ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                : 'bg-[#fcf2f4] border-[#e6c3cb] text-[#6e1222]'
            }`}
          >
            {statusNote.text}
          </div>
        )}
      </section>

      {/* Step 2 */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ebdadd]">
          <h2 className="text-base font-semibold text-[#211519]">02. Paste job description &amp; confirm details</h2>
          <span className="text-xs text-[#7d626a]">Auto-analyzes against your Master Resume</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Company name</span>
            <input
              type="text"
              value={job.company}
              onChange={(e) => onJobChange({ ...job, company: e.target.value })}
              placeholder="e.g., Bosch, Continental, Voith, BASF"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Job title</span>
            <input
              type="text"
              value={job.role}
              onChange={(e) => onJobChange({ ...job, role: e.target.value })}
              placeholder="e.g., Materials / Polymer Engineer (m/f/d)"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Job location</span>
            <input
              type="text"
              value={job.location}
              onChange={(e) => onJobChange({ ...job, location: e.target.value })}
              placeholder="Munich, Germany"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Company phone (optional)</span>
            <input
              type="text"
              value={job.phone}
              onChange={(e) => onJobChange({ ...job, phone: e.target.value })}
              placeholder="Optional"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-[#4a485b]">Job description</span>
              {analysis && (
                <span className="text-[11px] font-medium text-[#15803d] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Auto-analyzed · {analysis.jdWordCount} words
                </span>
              )}
            </div>
            <textarea
              value={job.description}
              onChange={(e) => onJobChange({ ...job, description: e.target.value })}
              rows={9}
              placeholder="Paste the full German or English job description here — ATS scoring, missing keywords, template match, and tailoring strategy appear automatically below…"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-5">
          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateLanguage('de', activeKeywords)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generatingLang === 'de' ? 'Generating DE…' : 'Generate DE CV & letter'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onGenerateLanguage('en', activeKeywords)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#2c151c] hover:bg-[#1e0d12] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generatingLang === 'en' ? 'Generating EN…' : 'Generate EN CV & letter'}
          </button>
          <button
            type="button"
            onClick={onSaveToTracker}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#211519] bg-white border border-[#d8bec5] hover:bg-[#faf2f4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            Save to tracker
          </button>
        </div>
      </section>

      {/* Step 3: Automatic Live ATS Analysis Dashboard */}
      {analysis && (
        <section className="space-y-5">
          {/* Score Overview + Metadata + Recommended Template */}
          <div className="glass-panel rounded-xl p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ebdadd]">
              <h2 className="text-base font-semibold text-[#211519] inline-flex items-center gap-2">
                <Target className="w-4 h-4 text-[#9b1c31]" />
                03. Automatic ATS analysis &amp; optimization plan
              </h2>
              <span className="text-xs text-[#7d626a]">
                Compared strictly against your saved Master Resume
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5 items-center">
              {/* Score Ring */}
              <div className="lg:col-span-3 flex items-center gap-4">
                <div className="relative w-24 h-24 shrink-0">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                    <circle cx="48" cy="48" r={ringRadius} fill="none" stroke="#eee4e7" strokeWidth="8" />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke={scoreTone}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-[#211519] tabular-nums">{analysis.overallScore}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-semibold" style={{ color: scoreTone }}>
                    {analysis.scoreLabel}
                  </div>
                  <div className="text-xs text-[#685057] mt-0.5">
                    {analysis.matchedKeywords.length} matched
                  </div>
                  <div className="text-xs text-[#685057]">
                    {analysis.missingKeywords.length} gap(s)
                  </div>
                </div>
              </div>

              {/* Role Context */}
              <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#faf5f6] border border-[#eadcdf]">
                  <div className="text-[#7d626a] inline-flex items-center gap-1 mb-1">
                    <Languages className="w-3.5 h-3.5" /> Language
                  </div>
                  <div className="font-semibold text-[#211519]">
                    {analysis.detectedLanguage === 'de'
                      ? 'German (DE)'
                      : analysis.detectedLanguage === 'en'
                        ? 'English (EN)'
                        : 'Bilingual (DE/EN)'}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#faf5f6] border border-[#eadcdf]">
                  <div className="text-[#7d626a] inline-flex items-center gap-1 mb-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Seniority
                  </div>
                  <div className="font-semibold text-[#211519] leading-tight">{analysis.seniority}</div>
                </div>
                <div className="col-span-2 p-3 rounded-lg bg-[#faf5f6] border border-[#eadcdf]">
                  <div className="text-[#7d626a] inline-flex items-center gap-1 mb-1">
                    <Layers className="w-3.5 h-3.5" /> Detected discipline
                  </div>
                  <div className="font-semibold text-[#211519]">{analysis.roleFamily}</div>
                </div>
              </div>

              {/* Recommended Template Card */}
              <div className="lg:col-span-5 p-4 rounded-xl bg-gradient-to-br from-[#2b1019] to-[#631526] text-white">
                <div className="text-[11px] uppercase tracking-[0.14em] text-white/75 mb-1">
                  Recommended resume template
                </div>
                <div className="text-base font-semibold">{analysis.recommendedTemplateName}</div>
                <p className="text-xs text-white/85 mt-1 leading-relaxed">
                  {analysis.recommendedTemplateReason}
                </p>
                <button
                  type="button"
                  onClick={() => onApplyRecommendedTemplate(analysis.recommendedTemplateId)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-[#6e1222] hover:bg-[#fcf2f4] rounded-md transition-colors cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Apply to German &amp; English CVs
                </button>
              </div>
            </div>

            {/* Category Breakdown Bars */}
            {analysis.categories.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#ebdadd]">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7d626a] mb-3">
                  Competency match by engineering discipline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                  {analysis.categories.map((cat) => (
                    <div key={cat.id}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[#211519]">{cat.label}</span>
                        <span className="font-semibold tabular-nums text-[#4f3a41]">
                          {cat.score}% ({cat.matched.length}/{cat.matched.length + cat.missing.length})
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#efe5e8] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${cat.score}%`,
                            backgroundColor:
                              cat.score >= 80 ? '#15803d' : cat.score >= 50 ? '#1d4ed8' : '#9b1c31',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Keywords Grid + Experience Priorities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="glass-panel rounded-xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#15803d] inline-flex items-center gap-1.5 mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Matched keywords on your resume ({analysis.matchedKeywords.length})
                </h3>
                {analysis.matchedKeywords.length > 0 ? (
                  <p className="text-xs text-[#2b2225] leading-relaxed">
                    {analysis.matchedKeywords.join(' · ')}
                  </p>
                ) : (
                  <p className="text-xs text-[#7d626a]">
                    No direct taxonomy overlaps detected yet — review custom terms in the posting manually.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#ebdadd]">
                <h3 className="text-sm font-semibold text-[#9b1c31] inline-flex items-center gap-1.5 mb-2">
                  <AlertTriangle className="w-4 h-4" />
                  Keywords not on your master resume ({analysis.missingKeywords.length})
                </h3>
                {analysis.missingKeywords.length > 0 ? (
                  <>
                    <p className="text-xs text-[#593d45] leading-relaxed">
                      {analysis.missingKeywords.join(' · ')}
                    </p>
                    <p className="text-[11px] text-[#7d626a] mt-2">
                      Integrity rule: Never add skills you do not genuinely have. Address gaps honestly with transferable testing, polymer, or manufacturing experience.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#15803d]">
                    Strong coverage — no major keyword gaps detected in this job description.
                  </p>
                )}
              </div>
            </div>

            <div className="glass-panel rounded-xl p-6">
              <h3 className="text-sm font-semibold text-[#211519] mb-3">
                Best experiences to emphasize
              </h3>
              <div className="space-y-3">
                {analysis.relevantExperiences.map((exp, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#faf5f6] border border-[#eadcdf]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#211519]">{exp.employer}</span>
                      <span className="text-[11px] text-[#7d626a] whitespace-nowrap">{exp.period}</span>
                    </div>
                    <p className="text-xs text-[#523d43] mt-1 leading-snug">{exp.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actionable Optimization Checklist */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="text-sm font-semibold text-[#211519] mb-3">
              ATS &amp; recruiter optimization workflow checklist
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.optimizations.map((opt, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-lg border border-[#e6d5da] bg-white/80 flex items-start gap-3"
                >
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      opt.priority === 'high'
                        ? 'bg-[#9b1c31]'
                        : opt.priority === 'medium'
                          ? 'bg-[#d97706]'
                          : 'bg-[#15803d]'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#211519]">{opt.title}</div>
                    <p className="text-xs text-[#685057] mt-0.5 leading-snug">{opt.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
