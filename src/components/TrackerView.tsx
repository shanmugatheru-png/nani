import { useMemo, useState } from 'react';
import { Download, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import type { ApplicationRow, ApplicationStatus, PageId } from '../types';
import { exportApplicationsToCsv } from '../utils/export';

interface TrackerViewProps {
  applications: ApplicationRow[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
  onDelete: (id: string) => void;
  onNavigate: (page: PageId) => void;
  onNotify: (msg: string) => void;
}

const STATUSES: ApplicationStatus[] = ['Added', 'Applied', 'Interview', 'Offer', 'Rejected'];
const STATUS_TEXT_COLOR: Record<ApplicationStatus, string> = {
  Added: 'text-[#475569]',
  Applied: 'text-[#1d4ed8]',
  Interview: 'text-[#b45309]',
  Offer: 'text-[#15803d]',
  Rejected: 'text-[#be123c]',
};

export function TrackerView({
  applications,
  onStatusChange,
  onDelete,
  onNavigate,
  onNotify,
}: TrackerViewProps) {
  const [query, setQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | ApplicationStatus>('All');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((row) => {
      if (filterStatus !== 'All' && row.status !== filterStatus) return false;
      if (!q) return true;
      return (
        row.company.toLowerCase().includes(q) ||
        row.role.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q)
      );
    });
  }, [applications, query, filterStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9b1c31] mb-1">Application pipeline</p>
          <h1 className="text-2xl md:text-[28px] font-semibold tracking-tight text-[#211519]">
            Application tracker
          </h1>
          <p className="text-sm text-[#685057] mt-1">
            Only applications you explicitly save appear here. Stored locally in your browser.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={applications.length === 0}
            onClick={() => {
              exportApplicationsToCsv(applications);
              onNotify('Exported rolecraft-applications.csv');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#211519] bg-white/85 border border-[#d8bec5] hover:bg-white disabled:opacity-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('job')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#9b1c31] hover:bg-[#7d1527] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add application
          </button>
        </div>
      </div>

      <section className="glass-panel rounded-xl overflow-hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between px-5 py-4 border-b border-[#ebdadd]">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f2e4e7] rounded-md">
            {(['All', ...STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterStatus === status
                    ? 'bg-white text-[#191826] shadow-xs'
                    : 'text-[#5d5b70] hover:text-[#191826]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-[#838197] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company or role…"
              className="w-full pl-8 pr-3 py-1.5 text-xs text-[#191826] bg-white border border-[#d8bec5] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9b1c31]/25 focus:border-[#9b1c31]"
            />
          </div>
        </div>

        {applications.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#5d5b70]">
              No applications saved yet. Use “Save to tracker” inside the Job Matcher to log your first application.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('job')}
              className="mt-4 px-4 py-2 text-sm font-medium text-[#7d1527] bg-[#f4e6e9] hover:bg-[#ecd7dc] rounded-md cursor-pointer"
            >
              Open Job Matcher
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#6f6d82]">
            No saved applications match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#ecebf3] text-xs font-medium text-[#6f6d82]">
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f0f5] text-sm">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#faf9fc]">
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#6f6d82] whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#191826]">
                      {row.company || 'Untitled'}
                    </td>
                    <td className="py-3 px-4 text-[#3c3a4c]">{row.role || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[#5d5b70]">{row.location || '—'}</td>
                    <td className="py-3 px-4">
                      <select
                        value={row.status}
                        onChange={(e) => onStatusChange(row.id, e.target.value as ApplicationStatus)}
                        className={`px-2 py-1 text-xs font-medium bg-white border border-[#d9d8e4] rounded-md ${STATUS_TEXT_COLOR[row.status]}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s} className="text-[#191826]">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {row.careerLink && (
                          <a
                            href={row.careerLink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-[#5d5b70] hover:text-[#191826] rounded-md"
                            aria-label="Open job posting"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {confirmId === row.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(row.id);
                              setConfirmId(null);
                            }}
                            className="px-2 py-1 text-xs font-medium text-[#be123c] bg-[#fff1f2] rounded-md cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(row.id)}
                            className="p-1.5 text-[#838197] hover:text-[#be123c] rounded-md cursor-pointer"
                            aria-label="Remove application"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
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
