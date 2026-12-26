import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  LayoutGrid,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Table2,
  User,
  X,
} from 'lucide-react';
import type {
  AiProviderId,
  ApplicationRow,
  ApplicationStatus,
  DocId,
  JobData,
  KeywordPlacement,
  MasterProfile,
  PageId,
  WordExportSettings,
} from './types';
import { CV_TEMPLATES, DEFAULT_WORD_SETTINGS, LETTER_TEMPLATES } from './data/templates';
import { DEFAULT_MASTER_PROFILE, STARTER_DOCS } from './data/profile';
import { DashboardView } from './components/DashboardView';
import { JobMatcherView } from './components/JobMatcherView';
import { MasterProfileView } from './components/MasterProfileView';
import { DocumentEditorView } from './components/DocumentEditorView';
import { TrackerView } from './components/TrackerView';
import { SettingsView } from './components/SettingsView';

const STORAGE_KEYS = {
  apps: 'cvstudio_applications_v10',
  profile: 'cvstudio_profile_v13',
  docs: 'cvstudio_docs_v14',
  placements: 'cvstudio_placements_v1',
  templates: 'cvstudio_templates_v14',
  word: 'cvstudio_word_v10',
  provider: 'cvstudio_provider_v1',
  model: 'cvstudio_model_v10',
  sidebar: 'cvstudio_sidebar_collapsed_v1',
};

const EMPTY_JOB: JobData = {
  url: '',
  company: '',
  role: '',
  location: '',
  phone: '',
  website: '',
  careerLink: '',
  description: '',
};

const DEFAULT_TEMPLATES: Record<DocId, string> = {
  deCV: 'de-standard',
  deCL: 'cl-din5008',
  enCV: 'ats-eng',
  enCL: 'cl-harvard',
};

const EMPTY_PLACEMENTS: Record<DocId, KeywordPlacement[]> = {
  deCV: [],
  deCL: [],
  enCV: [],
  enCL: [],
};

const PAGE_LABELS: Record<PageId, string> = {
  dashboard: 'Dashboard',
  job: 'Job matcher',
  profile: 'Master profile',
  deCV: 'German CV',
  deCL: 'German cover letter',
  enCV: 'English CV',
  enCL: 'English cover letter',
  tracker: 'Application tracker',
  settings: 'AI settings',
};

const PROVIDER_DISPLAY: Record<AiProviderId, string> = {
  gemini: 'Google Gemini',
  groq: 'Groq Cloud',
  cerebras: 'Cerebras',
  deepseek: 'DeepSeek',
  mistral: 'Mistral AI',
  openai: 'OpenAI (ChatGPT)',
  openrouter: 'OpenRouter',
  huggingface: 'Hugging Face',
};

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutGrid;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
      { id: 'job', label: 'Job matcher', icon: Search },
      { id: 'profile', label: 'Master profile', icon: User },
    ],
  },
  {
    title: 'Documents',
    items: [
      { id: 'deCV', label: 'German CV', icon: FileText },
      { id: 'deCL', label: 'German letter', icon: Mail },
      { id: 'enCV', label: 'English CV', icon: FileText },
      { id: 'enCL', label: 'English letter', icon: Mail },
    ],
  },
  {
    title: 'Pipeline',
    items: [
      { id: 'tracker', label: 'Tracker', icon: Table2 },
      { id: 'settings', label: 'AI settings', icon: Settings },
    ],
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function sanitizeTemplates(raw: Record<DocId, string>): Record<DocId, string> {
  const validCv = new Set(CV_TEMPLATES.map((t) => t.id));
  const validLetter = new Set(LETTER_TEMPLATES.map((t) => t.id));
  return {
    deCV: validCv.has(raw.deCV) ? raw.deCV : 'de-standard',
    enCV: validCv.has(raw.enCV) ? raw.enCV : 'ats-eng',
    deCL: validLetter.has(raw.deCL) ? raw.deCL : 'cl-din5008',
    enCL: validLetter.has(raw.enCL) ? raw.enCL : 'cl-harvard',
  };
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.sidebar) === '1';
    } catch {
      return false;
    }
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [headerSearchFocused, setHeaderSearchFocused] = useState(false);
  const navSearchRef = useRef<HTMLInputElement>(null);
  const headerSearchRef = useRef<HTMLInputElement>(null);

  const [applications, setApplications] = useState<ApplicationRow[]>(() =>
    readJson<ApplicationRow[]>(STORAGE_KEYS.apps, [])
  );
  const [profile, setProfile] = useState<MasterProfile>(() =>
    readJson<MasterProfile>(STORAGE_KEYS.profile, DEFAULT_MASTER_PROFILE)
  );
  const [docs, setDocs] = useState<Record<DocId, string>>(() =>
    readJson<Record<DocId, string>>(STORAGE_KEYS.docs, STARTER_DOCS)
  );
  const [placements, setPlacements] = useState<Record<DocId, KeywordPlacement[]>>(() =>
    readJson<Record<DocId, KeywordPlacement[]>>(STORAGE_KEYS.placements, EMPTY_PLACEMENTS)
  );
  const [templates, setTemplates] = useState<Record<DocId, string>>(() =>
    sanitizeTemplates(readJson<Record<DocId, string>>(STORAGE_KEYS.templates, DEFAULT_TEMPLATES))
  );
  const [wordSettings, setWordSettings] = useState<WordExportSettings>(() =>
    readJson<WordExportSettings>(STORAGE_KEYS.word, DEFAULT_WORD_SETTINGS)
  );
  const [provider, setProvider] = useState<AiProviderId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.provider) as AiProviderId | null;
      return saved && saved in PROVIDER_DISPLAY ? saved : 'gemini';
    } catch {
      return 'gemini';
    }
  });
  const [model, setModel] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.model) || 'gemini-3.5-flash-lite';
    } catch {
      return 'gemini-3.5-flash-lite';
    }
  });

  const [job, setJob] = useState<JobData>(EMPTY_JOB);
  const [fetchingJob, setFetchingJob] = useState(false);
  const [generatingLang, setGeneratingLang] = useState<'de' | 'en' | null>(null);
  const [jobStatusNote, setJobStatusNote] = useState<{ text: string; isError: boolean } | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = (msg: string, tone: 'info' | 'error' = 'info') => {
    setToast({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(applications)); } catch {}
  }, [applications]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile)); } catch {}
  }, [profile]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(docs)); } catch {}
  }, [docs]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.placements, JSON.stringify(placements)); } catch {}
  }, [placements]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(templates)); } catch {}
  }, [templates]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.word, JSON.stringify(wordSettings)); } catch {}
  }, [wordSettings]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.provider, provider); } catch {}
  }, [provider]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.model, model); } catch {}
  }, [model]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.sidebar, sidebarCollapsed ? '1' : '0'); } catch {}
  }, [sidebarCollapsed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSidebarCollapsed(false);
        setMobileNavOpen(true);
        setTimeout(() => navSearchRef.current?.focus(), 40);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredNavGroups = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) => item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [navSearch]);

  const flatJumpResults = useMemo(
    () => filteredNavGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.title }))),
    [filteredNavGroups]
  );

  const navigate = (page: PageId) => {
    setActivePage(page);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFetchJobUrl = async (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) {
      const msg = 'Paste a public job listing URL first.';
      setJobStatusNote({ text: msg, isError: true });
      notify(msg, 'error');
      return;
    }
    setFetchingJob(true);
    setJobStatusNote(null);
    try {
      const res = await fetch('/api/fetch-job', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: trimmed, provider, model }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || 'Could not fetch job posting.');
      }
      const x = payload.data || {};
      setJob({
        url: trimmed,
        company: x.company || job.company,
        role: x.role || job.role,
        location: x.location || job.location,
        phone: x.phone || job.phone,
        website: x.website || job.website,
        careerLink: x.careerLink || trimmed,
        description: x.description || job.description,
      });
      const noteText =
        `Job details extracted via ${payload.provider || PROVIDER_DISPLAY[provider]}. Confirm the fields below before generating DE or EN documents.` +
        (payload.failoverNote ? ` ${payload.failoverNote}` : '') +
        (x.extractionNote ? ` ${x.extractionNote}` : '');
      setJobStatusNote({ text: noteText, isError: false });
      notify('Job details fetched.');
      if (activePage === 'dashboard') {
        navigate('job');
      }
    } catch (err) {
      const msg =
        (err instanceof Error ? err.message : 'Fetch failed.') +
        ' You can paste the description manually.';
      setJobStatusNote({ text: msg, isError: true });
      notify(msg, 'error');
    } finally {
      setFetchingJob(false);
    }
  };

  const handleGenerateLanguage = async (language: 'de' | 'en', keywords: string[]) => {
    if (!job.company.trim() && !job.role.trim() && job.description.trim().length < 30) {
      const msg = 'Add a company name, job title, or pasted job description first.';
      setJobStatusNote({ text: msg, isError: true });
      notify(msg, 'error');
      return;
    }
    setGeneratingLang(language);
    setJobStatusNote(null);
    try {
      const res = await fetch('/api/generate-documents', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, model, language, job, profile, keywords }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || 'Document generation failed.');
      }
      const d = payload.docs || {};
      const p = payload.placements || {};
      const failoverSuffix = payload.failoverNote ? ` (${payload.failoverNote})` : '';

      if (language === 'de') {
        setDocs((prev) => ({
          ...prev,
          deCV: d.deCV || prev.deCV,
          deCL: d.deCoverLetter || prev.deCL,
        }));
        setPlacements((prev) => ({
          ...prev,
          deCV: Array.isArray(p.deCV) ? p.deCV : [],
          deCL: Array.isArray(p.deCL) ? p.deCL : [],
        }));
        setJobStatusNote({
          text: `German CV and German cover letter generated with ${payload.provider || PROVIDER_DISPLAY[provider]}.${failoverSuffix} Woven keywords are highlighted in the editor.`,
          isError: false,
        });
        notify('German CV & cover letter generated.');
        navigate('deCV');
      } else {
        setDocs((prev) => ({
          ...prev,
          enCV: d.enCV || prev.enCV,
          enCL: d.enCoverLetter || prev.enCL,
        }));
        setPlacements((prev) => ({
          ...prev,
          enCV: Array.isArray(p.enCV) ? p.enCV : [],
          enCL: Array.isArray(p.enCL) ? p.enCL : [],
        }));
        setJobStatusNote({
          text: `English CV and English cover letter generated with ${payload.provider || PROVIDER_DISPLAY[provider]}.${failoverSuffix} Woven keywords are highlighted in the editor.`,
          isError: false,
        });
        notify('English CV & cover letter generated.');
        navigate('enCV');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      setJobStatusNote({ text: msg, isError: true });
      notify(msg, 'error');
    } finally {
      setGeneratingLang(null);
    }
  };

  const handleSaveToTracker = () => {
    if (!job.company.trim() && !job.role.trim()) {
      notify('Enter a company name or job title before saving.', 'error');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const newRow: ApplicationRow = {
      id: `${Date.now()}`,
      date: today,
      company: job.company.trim() || 'Untitled company',
      role: job.role.trim() || 'Untitled role',
      location: job.location.trim(),
      phone: job.phone.trim(),
      website: job.website.trim(),
      careerLink: job.careerLink.trim() || job.url.trim(),
      status: 'Added',
    };
    setApplications((prev) => [newRow, ...prev]);
    notify(`Saved ${newRow.company} to tracker.`);
  };

  const handleStatusChange = (id: string, status: ApplicationStatus) => {
    setApplications((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  const handleDeleteApplication = (id: string) => {
    setApplications((prev) => prev.filter((r) => r.id !== id));
    notify('Application removed from tracker.');
  };

  const isDocPage =
    activePage === 'deCV' ||
    activePage === 'deCL' ||
    activePage === 'enCV' ||
    activePage === 'enCL';

  return (
    <div className="min-h-screen flex text-[#211519]">
      {mobileNavOpen && (
        <div
          className="no-print fixed inset-0 bg-[#1a080d]/50 backdrop-blur-[2px] z-30 md:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed md:sticky top-0 left-0 z-40 h-screen bg-[#210b12]/94 backdrop-blur-xl border-r border-white/10 text-[#f2e4e8] flex flex-col transition-all duration-200 shrink-0 shadow-[4px_0_28px_-12px_rgba(33,11,18,0.5)] ${
          sidebarCollapsed ? 'md:w-[68px]' : 'md:w-[248px]'
        } ${mobileNavOpen ? 'translate-x-0 w-[248px]' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="h-[64px] px-4 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer group"
          >
            <img
              src="/src/assets/images/rolecraft_logo_1798274017159.jpg"
              alt="RoleCraft logo"
              referrerPolicy="no-referrer"
              className="rolecraft-logo-float w-9 h-9 rounded-xl object-cover border border-white/30 shrink-0 bg-[#7d1527]"
            />
            {!sidebarCollapsed && (
              <span
                className="text-[19px] leading-none whitespace-nowrap inline-flex items-baseline"
                aria-label="RoleCraft"
              >
                {'RoleCraft'.split('').map((ch, idx) => (
                  <span
                    key={idx}
                    className="rolecraft-wordmark-text rolecraft-letter"
                    style={{ animationDelay: `${idx * 0.14}s` }}
                  >
                    {ch}
                  </span>
                ))}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="md:hidden p-1.5 text-[#cca8b2] hover:text-white rounded-md cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="px-3 pt-4 pb-2">
            <div className="jump-bar-wrap">
              <div className="relative flex items-center rounded-[10px] bg-[#2a0f18]/95 overflow-hidden">
                <Search className="w-3.5 h-3.5 text-[#f09ab0] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  ref={navSearchRef}
                  type="text"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const first = filteredNavGroups[0]?.items[0];
                      if (first) navigate(first.id);
                    } else if (e.key === 'Escape') {
                      setNavSearch('');
                    }
                  }}
                  placeholder=""
                  aria-label="Jump to page"
                  className="w-full pl-8 pr-11 py-2 text-xs bg-transparent text-white border-0 focus:outline-none relative z-10"
                />
                {!navSearch && (
                  <div className="pointer-events-none absolute left-8 right-10 top-1/2 -translate-y-1/2 overflow-hidden text-[11px] text-[#d3a7b4]">
                    <div className="jump-ticker">
                      <span className="mr-6">Jump to page… · Dashboard · German CV · English CV · Tracker</span>
                      <span className="mr-6">Jump to page… · Dashboard · German CV · English CV · Tracker</span>
                    </div>
                  </div>
                )}
                <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono text-[#e8bcc8] bg-white/10 px-1.5 py-0.5 rounded border border-white/15 pointer-events-none z-10">
                  ⌘K
                </kbd>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {filteredNavGroups.map((group) => (
            <div key={group.title}>
              {!sidebarCollapsed && (
                <div className="px-2.5 mb-1.5 text-[11px] font-medium text-[#b48996]">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-[#9b1c31] to-[#7d1527] text-white font-medium shadow-xs'
                          : 'text-[#dfc8cf] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="hidden md:flex items-center justify-between px-3 py-3 border-t border-white/10">
          {!sidebarCollapsed && (
            <span className="text-[11px] text-[#c29ca7] truncate">
              {PROVIDER_DISPLAY[provider]}
            </span>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 text-[#cca8b2] hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-20 h-[64px] bg-white/75 backdrop-blur-xl border-b border-[#e4ced4]/80 px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 -ml-1 text-[#5c3e47] hover:text-[#211519] rounded-md cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#7a5d66] truncate whitespace-nowrap flex items-center">
              <span className="rolecraft-wordmark-dark text-[15px]">RoleCraft</span>
              <span className="mx-2 text-[#ccb2b9]">/</span>
              <span className="font-medium text-[#211519]">{PAGE_LABELS[activePage]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:block relative w-[250px]">
              <div className="jump-bar-wrap-light">
                <div className="relative flex items-center rounded-[10px] bg-white/95 overflow-hidden">
                  <Search className="w-3.5 h-3.5 text-[#9b1c31] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    ref={headerSearchRef}
                    type="text"
                    value={navSearch}
                    onFocus={() => setHeaderSearchFocused(true)}
                    onBlur={() => setTimeout(() => setHeaderSearchFocused(false), 140)}
                    onChange={(e) => setNavSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && flatJumpResults[0]) {
                        navigate(flatJumpResults[0].id);
                        setNavSearch('');
                        headerSearchRef.current?.blur();
                      } else if (e.key === 'Escape') {
                        setNavSearch('');
                        headerSearchRef.current?.blur();
                      }
                    }}
                    placeholder=""
                    aria-label="Quick jump to page"
                    className="w-full pl-8 pr-11 py-1.5 text-xs bg-transparent text-[#211519] focus:outline-none relative z-10"
                  />
                  {!navSearch && (
                    <div className="pointer-events-none absolute left-8 right-10 top-1/2 -translate-y-1/2 overflow-hidden text-[11px] text-[#84626d]">
                      <div className="jump-ticker">
                        <span className="mr-6">Jump to page… · Resume · Cover letter · Tracker</span>
                        <span className="mr-6">Jump to page… · Resume · Cover letter · Tracker</span>
                      </div>
                    </div>
                  )}
                  <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-mono text-[#7d1527] bg-[#f6e8ec] px-1.5 py-0.5 rounded border border-[#e3c7cf] pointer-events-none z-10">
                    ⌘K
                  </kbd>
                </div>
              </div>

              {headerSearchFocused && (
                <div className="absolute right-0 mt-2 w-full rounded-xl bg-white/95 backdrop-blur-xl border border-[#e3ccd2] shadow-xl p-1.5 z-40">
                  {flatJumpResults.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-[#7d626a]">No matching page</div>
                  ) : (
                    flatJumpResults.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            navigate(item.id);
                            setNavSearch('');
                            setHeaderSearchFocused(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-lg text-[#211519] hover:bg-[#f6e8ec] cursor-pointer transition-colors"
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <Icon className="w-3.5 h-3.5 text-[#9b1c31]" />
                            {item.label}
                          </span>
                          <span className="text-[10px] text-[#8c6c75]">{item.group}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('job')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              Job matcher
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 py-6 md:px-8 md:py-8">
          {activePage === 'dashboard' && (
            <DashboardView
              applications={applications}
              job={job}
              onJobChange={setJob}
              onNavigate={navigate}
              onFetchJobUrl={handleFetchJobUrl}
              onGenerateLanguage={handleGenerateLanguage}
              fetchingJob={fetchingJob}
              generatingLang={generatingLang}
              defaultCvTemplateId={templates.deCV}
              defaultLetterTemplateId={templates.deCL}
              onApplyDefaultTemplates={(cvId, letterId) => {
                setTemplates({ deCV: cvId, enCV: cvId, deCL: letterId, enCL: letterId });
              }}
              onNotify={notify}
            />
          )}

          {activePage === 'job' && (
            <JobMatcherView
              job={job}
              profile={profile}
              onJobChange={setJob}
              onFetchJobUrl={handleFetchJobUrl}
              onGenerateLanguage={handleGenerateLanguage}
              onSaveToTracker={handleSaveToTracker}
              onApplyRecommendedTemplate={(tplId) => {
                const match = CV_TEMPLATES.find((t) => t.id === tplId);
                setTemplates((prev) => ({ ...prev, deCV: tplId, enCV: tplId }));
                if (match) {
                  setWordSettings((prev) => ({
                    ...prev,
                    font: match.font as WordExportSettings['font'],
                    accentHex: match.accent.replace('#', ''),
                  }));
                  notify(`Applied "${match.name}" to both German & English CVs.`);
                }
              }}
              fetchingJob={fetchingJob}
              generatingLang={generatingLang}
              statusNote={jobStatusNote}
              activeProviderLabel={PROVIDER_DISPLAY[provider]}
            />
          )}

          {activePage === 'profile' && (
            <MasterProfileView profile={profile} onChange={setProfile} onNotify={notify} />
          )}

          {isDocPage && (
            <DocumentEditorView
              key={activePage}
              docId={activePage}
              content={docs[activePage]}
              templateId={templates[activePage]}
              wordSettings={wordSettings}
              keywordPlacements={placements[activePage]}
              job={job}
              profile={profile}
              authorName={profile.fullName}
              onContentChange={(next) =>
                setDocs((prev) => ({ ...prev, [activePage]: next }))
              }
              onTemplateChange={(nextTemplateId) =>
                setTemplates((prev) => ({ ...prev, [activePage]: nextTemplateId }))
              }
              onWordSettingsChange={setWordSettings}
              onResetStarter={() => {
                setDocs((prev) => ({ ...prev, [activePage]: STARTER_DOCS[activePage] }));
                setPlacements((prev) => ({ ...prev, [activePage]: [] }));
                notify('Starter draft restored.');
              }}
              onNotify={notify}
            />
          )}

          {activePage === 'tracker' && (
            <TrackerView
              applications={applications}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteApplication}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {activePage === 'settings' && (
            <SettingsView
              provider={provider}
              model={model}
              onSelectProviderModel={(nextProvider, nextModel) => {
                setProvider(nextProvider);
                setModel(nextModel);
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 text-sm font-medium rounded-lg shadow-xl border backdrop-blur-md ${
            toast.tone === 'error'
              ? 'bg-[#7f1d1d]/95 border-[#991b1b] text-white'
              : 'bg-[#210b12]/94 border-[#572031] text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
