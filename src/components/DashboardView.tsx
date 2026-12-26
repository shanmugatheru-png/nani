import { useMemo, useState } from 'react';
import { ArrowRight, Award, BarChart3, Briefcase, CalendarCheck2, Clock3, Download, FileText, Search, Sparkles, TrendingUp } from 'lucide-react';
import type {
  ApplicationRow,
  ApplicationStatus,
  JobData,
  PageId,
} from '../types';
import { CV_TEMPLATES, LETTER_TEMPLATES, PROFILE_KEYWORDS } from '../data/templates';
import { findMatchingKeywords } from '../utils/export';

interface DashboardViewProps {
  applications: ApplicationRow[];
  job: JobData;
  onJobChange: (next: JobData) => void;
  onNavigate: (page: PageId) => void;
  onFetchJobUrl: (url: string) => Promise<void>;
  onGenerateLanguage: (language: 'de' | 'en', keywords: string[]) => Promise<void>;
  fetchingJob: boolean;
  generatingLang: 'de' | 'en' | null;
  defaultCvTemplateId: string;
  defaultLetterTemplateId: string;
  onApplyDefaultTemplates: (cvId: string, letterId: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const STATUS_LIST: ApplicationStatus[] = ['Added', 'Applied', 'Interview', 'Offer', 'Rejected'];
const STATUS_COLOR: Record<ApplicationStatus, string> = {
  Added: '#94a3b8',
  Applied: '#2563eb',
  Interview: '#d97706',
  Offer: '#16a34a',
  Rejected: '#dc2626',
};

export function DashboardView({
  applications,
  job,
  onJobChange,
  onNavigate,
  onFetchJobUrl,
  onGenerateLanguage,
  fetchingJob,
  generatingLang,
  defaultCvTemplateId,
  defaultLetterTemplateId,
  onApplyDefaultTemplates,
  onNotify,
}: DashboardViewProps) {
  const [cvTpl, setCvTpl] = useState(defaultCvTemplateId);
  const [letterTpl, setLetterTpl] = useState(defaultLetterTemplateId);
  const [matchedKeywords, setMatchedKeywords] = useState<string[]>([]);
  const [trendMonths, setTrendMonths] = useState<6 | 12>(6);

  const stats = useMemo(() => {
    const total = applications.length;
    const appliedOrMore = applications.filter((a) => a.status !== 'Added').length;
    const interviewsOrMore = applications.filter((a) => a.status === 'Interview' || a.status === 'Offer').length;
    const interviews = applications.filter((a) => a.status === 'Interview').length;
    const offers = applications.filter((a) => a.status === 'Offer').length;
    const active = applications.filter((a) => a.status === 'Added' || a.status === 'Applied').length;
    const responseRate = appliedOrMore ? Math.round((interviewsOrMore / appliedOrMore) * 100) : 0;
    const interviewRate = total ? Math.round((interviewsOrMore / total) * 100) : 0;
    const offerRate = interviewsOrMore ? Math.round((offers / interviewsOrMore) * 100) : 0;
    return { total, appliedOrMore, interviewsOrMore, interviews, offers, active, responseRate, interviewRate, offerRate };
  }, [applications]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; label: string; count: number }[] = [];
    for (let i = trendMonths - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      buckets.push({ key, label, count: 0 });
    }
    for (const app of applications) {
      const key = app.date.slice(0, 7);
      const hit = buckets.find((b) => b.key === key);
      if (hit) hit.count += 1;
    }
    return buckets;
  }, [applications, trendMonths]);

  const maxMonthly = Math.max(1, ...monthlyData.map((m) => m.count));
  const peakBucket = useMemo(() => {
    if (!applications.length) return null;
    return monthlyData.reduce((best, cur) => (cur.count > best.count ? cur : best), monthlyData[0]);
  }, [monthlyData, applications.length]);

  const donutSegments = useMemo(() => {
    const total = applications.length;
    if (!total) return [];
    const radius = 52;
    const circ = 2 * Math.PI * radius;
    let offset = 0;
    return STATUS_LIST.map((status) => {
      const count = applications.filter((a) => a.status === status).length;
      const frac = count / total;
      const len = frac * circ;
      const seg = { status, count, pct: Math.round(frac * 100), dash: `${len} ${circ}`, offset: -offset, color: STATUS_COLOR[status] };
      offset += len;
      return seg;
    }).filter((s) => s.count > 0);
  }, [applications]);

  const handleAnalyze = () => {
    const hits = findMatchingKeywords(`${job.role} ${job.description}`, PROFILE_KEYWORDS);
    setMatchedKeywords(hits);
    if (hits.length === 0) {
      onNotify('No predefined profile keywords found. The AI will extract terms directly from the description.');
    }
  };

  const handleQuickGenerate = async (lang: 'de' | 'en') => {
    const hits = matchedKeywords.length
      ? matchedKeywords
      : findMatchingKeywords(`${job.role} ${job.description}`, PROFILE_KEYWORDS);
    await onGenerateLanguage(lang, hits);
  };

  const busy = generatingLang !== null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9b1c31] mb-1">Overview</p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[#211519]">
            RoleCraft Workspace
          </h1>
          <p className="text-sm text-[#685057] mt-1 max-w-2xl">
            Match job postings against your master profile, weave keywords naturally, and export justified single-page A4 PDF/A or Word documents.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('job')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Search className="w-4 h-4" />
            New application
          </button>
        </div>
      </div>

      {/* Animated Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total applications',
            value: stats.total,
            sub: 'Saved in tracker',
            pct: stats.total > 0 ? 100 : 12,
            cls: 'kpi-card-crimson',
            orbColor: 'rgba(255, 118, 146, 0.55)',
            barColor: '#ffb3c3',
            Icon: Briefcase,
            delay: '0ms',
          },
          {
            label: 'In progress',
            value: stats.active,
            sub: 'Added or applied',
            pct: stats.total > 0 ? Math.max(8, Math.round((stats.active / stats.total) * 100)) : 8,
            cls: 'kpi-card-slate',
            orbColor: 'rgba(116, 178, 255, 0.5)',
            barColor: '#a8d1ff',
            Icon: Clock3,
            delay: '80ms',
          },
          {
            label: 'Interviews',
            value: stats.interviews,
            sub: 'Active stages',
            pct: stats.total > 0 ? Math.max(8, Math.round((stats.interviews / stats.total) * 100)) : 8,
            cls: 'kpi-card-amber',
            orbColor: 'rgba(255, 198, 92, 0.5)',
            barColor: '#ffd98a',
            Icon: CalendarCheck2,
            delay: '160ms',
          },
          {
            label: 'Offers',
            value: stats.offers,
            sub: 'Received offers',
            pct: stats.total > 0 ? Math.max(8, Math.round((stats.offers / stats.total) * 100)) : 8,
            cls: 'kpi-card-emerald',
            orbColor: 'rgba(94, 234, 178, 0.48)',
            barColor: '#9af5cf',
            Icon: Award,
            delay: '240ms',
          },
        ].map(({ label, value, sub, pct, cls, orbColor, barColor, Icon, delay }, idx) => (
          <div
            key={label}
            className={`kpi-card ${cls} p-5 text-white`}
            style={{ animationDelay: delay }}
          >
            <div
              className="kpi-orb w-28 h-28 -top-8 -right-8"
              style={{ background: orbColor, animationDelay: `${idx * 1.4}s` }}
            />
            <div
              className="kpi-orb w-20 h-20 -bottom-6 -left-6"
              style={{ background: orbColor, opacity: 0.35, animationDelay: `${idx * 1.8 + 0.7}s` }}
            />
            <div className="kpi-sheen" style={{ animationDelay: `${idx * 1.25}s` }} />

            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="text-xs font-medium text-white/80 tracking-wide">{label}</div>
              <div className="w-8 h-8 rounded-lg bg-white/14 border border-white/20 flex items-center justify-center shrink-0 backdrop-blur-xs">
                <Icon className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="relative z-10 mt-3 text-3xl sm:text-[34px] font-bold tracking-tight text-white tabular-nums font-mono leading-none">
              {value}
            </div>
            <div className="relative z-10 mt-1.5 text-xs text-white/70">{sub}</div>

            <div className="relative z-10 mt-4 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="kpi-bar-fill h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: barColor }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Quick Job Matcher */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ecebf3]">
          <div>
            <h2 className="text-base font-semibold text-[#191826]">Quick job matcher</h2>
            <p className="text-xs text-[#5d5b70] mt-0.5">
              Fetch or paste a job description, then generate German (DE) or English (EN) tailored documents independently.
            </p>
          </div>
          <span className="text-xs text-[#5d5b70]">DE · EN separate generation</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Company name</span>
            <input
              type="text"
              value={job.company}
              onChange={(e) => onJobChange({ ...job, company: e.target.value })}
              placeholder="e.g. Honda R&D Europe"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Job title</span>
            <input
              type="text"
              value={job.role}
              onChange={(e) => onJobChange({ ...job, role: e.target.value })}
              placeholder="e.g. Project Engineer Materials"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Location</span>
            <input
              type="text"
              value={job.location}
              onChange={(e) => onJobChange({ ...job, location: e.target.value })}
              placeholder="e.g. Offenbach, Germany"
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </label>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-[#4a485b] mb-1.5">Paste job URL</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={job.url}
              onChange={(e) => onJobChange({ ...job, url: e.target.value, careerLink: e.target.value })}
              placeholder="https://company.com/careers/job-title"
              className="flex-1 min-w-0 px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
            <button
              type="button"
              disabled={fetchingJob}
              onClick={() => onFetchJobUrl(job.url)}
              className="px-4 py-2 text-sm font-medium text-[#211519] bg-[#f4e6e9] hover:bg-[#ecd7dc] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fetchingJob ? 'Fetching…' : 'Fetch job details'}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-[#4a485b] mb-1.5">
            Or paste full job description
          </label>
          <textarea
            value={job.description}
            onChange={(e) => onJobChange({ ...job, description: e.target.value })}
            rows={4}
            placeholder="Paste the complete job posting text here…"
            className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d8bec5] rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4">
          <button
            type="button"
            onClick={handleAnalyze}
            className="px-4 py-2 text-sm font-medium text-[#191826] bg-white border border-[#d9d8e4] hover:bg-[#f6f6f9] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Find matching keywords
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickGenerate('de')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generatingLang === 'de' ? 'Generating DE…' : 'Generate DE documents'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleQuickGenerate('en')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#2c151c] hover:bg-[#1e0d12] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {generatingLang === 'en' ? 'Generating EN…' : 'Generate EN documents'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('job')}
            className="inline-flex items-center gap-1 px-2 py-2 text-sm font-medium text-[#9b1c31] hover:text-[#7d1527] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open full matcher
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {matchedKeywords.length > 0 && (
          <p className="mt-4 pt-3 border-t border-[#ecebf3] text-xs text-[#4a485b]">
            <span className="font-semibold text-[#191826]">Matched profile keywords ({matchedKeywords.length}): </span>
            {matchedKeywords.join(' · ')}
          </p>
        )}
      </section>

      {/* Curated 10 templates quick switcher */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#ebdadd]">
          <div>
            <h2 className="text-base font-semibold text-[#211519]">Document templates</h2>
            <p className="text-xs text-[#685057] mt-0.5">
              5 German &amp; European engineering resume templates (Standard Lebenslauf, Modern European, ATS Engineering, Technical R&amp;D, Executive) and 10 cover letter styles.
            </p>
          </div>
          <span className="text-xs text-[#685057]">5 CV · 10 Cover Letter</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Default resume template</span>
            <select
              value={cvTpl}
              onChange={(e) => setCvTpl(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d9d8e4] rounded-md"
            >
              {CV_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-[#4a485b] mb-1.5">Default cover-letter template</span>
            <select
              value={letterTpl}
              onChange={(e) => setLetterTpl(e.target.value)}
              className="w-full px-3 py-2 text-sm text-[#191826] bg-white border border-[#d9d8e4] rounded-md"
            >
              {LETTER_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              onApplyDefaultTemplates(cvTpl, letterTpl);
              onNotify('Selected templates applied to German and English documents.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#211519] bg-[#f4e6e9] hover:bg-[#ecd7dc] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Apply templates to documents
          </button>
        </div>
      </section>

      {/* Upgraded Interactive Analytics Suite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Applications Trend with 6M / 12M switcher */}
        <div className="lg:col-span-7 glass-panel rounded-xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#211519] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#9b1c31]" />
                Applications trend
              </h2>
              <p className="text-xs text-[#7d626a] mt-0.5">
                {peakBucket && peakBucket.count > 0
                  ? `Peak month: ${peakBucket.label} (${peakBucket.count} saved)`
                  : 'Save roles in Job Matcher to populate live trend bars.'}
              </p>
            </div>
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#f2e4e7] border border-[#e2cdd2]">
              {([6, 12] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMonths(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                    trendMonths === m
                      ? 'bg-white text-[#7d1527] shadow-xs'
                      : 'text-[#685057] hover:text-[#211519]'
                  }`}
                >
                  {m}M
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-2.5 sm:gap-3.5 h-48 pt-4 border-b border-[#ebdadd] flex-1">
            {monthlyData.map((m) => {
              const isPeak = peakBucket && peakBucket.key === m.key && m.count > 0;
              return (
                <div key={m.key} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 group">
                  <span className={`text-[11px] font-mono tabular-nums transition-colors ${isPeak ? 'font-bold text-[#9b1c31]' : 'text-[#685057]'}`}>
                    {m.count}
                  </span>
                  <div
                    className={`w-full max-w-[38px] rounded-t-md transition-all duration-500 ${
                      isPeak
                        ? 'bg-gradient-to-t from-[#6e1222] via-[#9b1c31] to-[#e0526b] shadow-sm'
                        : 'bg-gradient-to-t from-[#8c1d32]/85 to-[#c44d63]/80 group-hover:from-[#7d1527] group-hover:to-[#d93f5d]'
                    }`}
                    style={{ height: `${Math.max(5, (m.count / maxMonthly) * 124)}px` }}
                    title={`${m.label}: ${m.count} applications`}
                  />
                  <span className="text-[11px] text-[#7d626a] pb-2">{m.label}</span>
                </div>
              );
            })}
          </div>

          {/* Live Conversion Ratio Strip */}
          <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-[#f2e6e9]">
            <div>
              <div className="text-[11px] text-[#7d626a]">Response rate</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#211519]">{stats.responseRate}%</div>
            </div>
            <div>
              <div className="text-[11px] text-[#7d626a]">Interview rate</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#b45309]">{stats.interviewRate}%</div>
            </div>
            <div>
              <div className="text-[11px] text-[#7d626a]">Offer rate</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#15803d]">{stats.offerRate}%</div>
            </div>
          </div>
        </div>

        {/* Status Donut Ring + Pipeline Breakdown */}
        <div className="lg:col-span-5 glass-panel rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#191826] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#9b1c31]" />
              Status breakdown
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#6f6d82]">{applications.length} total</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 flex-1">
            <div className="relative w-[132px] h-[132px] shrink-0">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
                <circle cx="66" cy="66" r="52" fill="none" stroke="#efe5e8" strokeWidth="14" />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.status}
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={seg.dash}
                    strokeDashoffset={seg.offset}
                    className="transition-all duration-500"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#211519] leading-none">
                  {applications.length}
                </span>
                <span className="text-[10px] text-[#7d626a] mt-0.5 uppercase tracking-wider">Saved</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {STATUS_LIST.map((status) => {
                const count = applications.filter((a) => a.status === status).length;
                const pct = applications.length ? Math.round((count / applications.length) * 100) : 0;
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#3c3a4c]">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLOR[status] }} />
                        {status}
                      </span>
                      <span className="font-mono tabular-nums text-[#191826]">
                        {count} <span className="text-[#8a757b]">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#f2e8eb] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: STATUS_COLOR[status] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Conversion Pipeline Funnel */}
      <section className="glass-panel rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#211519]">Conversion pipeline</h2>
            <p className="text-xs text-[#7d626a] mt-0.5">
              Live stage-by-stage progression across your saved applications.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9b1c31] hover:text-[#7d1527] cursor-pointer"
          >
            Update stages
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {[
            { label: 'Saved', count: stats.total, pct: stats.total ? 100 : 0, color: '#64748b' },
            { label: 'Applied+', count: stats.appliedOrMore, pct: stats.total ? Math.round((stats.appliedOrMore / stats.total) * 100) : 0, color: '#2563eb' },
            { label: 'Interview+', count: stats.interviewsOrMore, pct: stats.total ? Math.round((stats.interviewsOrMore / stats.total) * 100) : 0, color: '#d97706' },
            { label: 'Offers', count: stats.offers, pct: stats.total ? Math.round((stats.offers / stats.total) * 100) : 0, color: '#16a34a' },
          ].map((stage) => (
            <div key={stage.label} className="p-3.5 rounded-lg bg-white/80 border border-[#ead8dd]">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#5e474e]">{stage.label}</span>
                <span className="text-xs font-mono tabular-nums font-semibold" style={{ color: stage.color }}>
                  {stage.pct}%
                </span>
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#211519]">{stage.count}</div>
              <div className="mt-2 h-2 rounded-full bg-[#f2e8eb] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${stage.pct}%`, backgroundColor: stage.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Applications */}
      <section className="glass-panel rounded-xl">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#ebdadd]">
          <h2 className="text-base font-semibold text-[#211519]">Recent applications</h2>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9b1c31] hover:text-[#7d1527] whitespace-nowrap shrink-0 cursor-pointer"
          >
            View tracker
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {applications.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-[#685057]">
              No applications saved yet. Use the Job Matcher to save your first posting.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('job')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#7d1527] bg-[#f4e6e9] hover:bg-[#ecd7dc] rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 rotate-180" />
              Open Job Matcher
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ecebf3] text-xs font-medium text-[#6f6d82]">
                  <th className="py-3 px-6">Company</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f0f5] text-sm">
                {applications.slice(0, 5).map((row) => (
                  <tr key={row.id} className="hover:bg-[#faf9fc]">
                    <td className="py-3 px-6 font-medium text-[#191826]">{row.company}</td>
                    <td className="py-3 px-4 text-[#4a485b]">{row.role}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#6f6d82]">{row.date}</td>
                    <td className="py-3 px-6 text-right text-xs font-medium" style={{ color: STATUS_COLOR[row.status] }}>
                      {row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
