import React, { useState } from 'react';
import { Clock, Download, ExternalLink, Search, Trash2 } from 'lucide-react';
import type { HistoryItem } from '../../types';
import { formatRelativeDate, getScoreColor } from '../../lib/utils';
import { exportAnalysis } from '../../lib/report';

interface HistoryTabProps {
  history: HistoryItem[];
  onOpenItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  history,
  onOpenItem,
  onDeleteItem,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');

  const filtered = history.filter((h) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      h.company.toLowerCase().includes(q) ||
      h.role.toLowerCase().includes(q) ||
      h.resumeName.toLowerCase().includes(q)
    );
  });

  if (history.length === 0) {
    return (
      <div className="pc-card flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <Clock className="h-8 w-8 text-purple-400 mb-2.5" />
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Saved History</h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[260px]">
          Every completed analysis is automatically saved locally so you can revisit and export it
          anytime.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-in-up">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search company, role, resume…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pc-input pl-8"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            if (confirm('Clear all saved analysis history?')) onClearAll();
          }}
          className="pc-btn-secondary px-2.5 py-2 text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
          title="Clear history"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        {filtered.map((item) => {
          const colors = getScoreColor(item.overallScore);
          return (
            <div key={item.id} className="pc-card p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.role}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.company} · {item.resumeName}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {formatRelativeDate(item.analyzedAt)} ·{' '}
                    {item.eligibilityStatus.replace('_', ' ')}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-extrabold ${colors.bg}`}
                >
                  {item.overallScore}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="pc-btn-secondary flex-1 py-1.5 text-[11px]"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open Report
                </button>
                <button
                  type="button"
                  onClick={() => exportAnalysis(item.result, item.resumeName, 'html')}
                  className="pc-btn-secondary px-2.5 py-1.5"
                  title="Download HTML report"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                  title="Delete entry"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
