import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api } from '../api';
import { Card, Chips, ErrorBox, Spinner, Tag, Thumb } from '../components/ui';
import { CONTENT_KINDS, KIND_LABELS, formatDay, formatNumber } from '../labels';
import useLoad from '../useLoad';

const PER_PAGE = 20;

/** Find any video, article or ad and open it to set its ranges or type in its numbers. */
export default function ContentScreen({ onOpen }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(
    () => api.get('/admin/insights/items', { period: '30d', search: query, kind, page, per_page: PER_PAGE, sort: query ? 'views' : 'published_on' })
      .then((res) => ({ items: res.data, meta: res.meta })),
    [query, kind, page],
  );
  const list = useLoad(load);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search videos, articles and advertisers"
            className="w-full rounded-2xl border border-line bg-white py-3 pl-10 pr-4 text-sm font-semibold text-navy placeholder:text-slate-400 focus:outline-none focus:border-navy"
          />
        </label>
        <Chips options={CONTENT_KINDS} value={kind} onChange={(value) => { setKind(value); setPage(1); }} />
      </div>

      <Card title={query ? `Results for “${query}”` : 'Newest first'} subtitle="Views are for the last 30 days">
        {!list.data && !list.error && <Spinner />}
        {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
        {list.data && (
          <div className={list.loading ? 'opacity-60 transition-opacity' : ''}>
            {list.data.items.length === 0 && <p className="py-10 text-center text-sm font-medium text-slate-400">Nothing found.</p>}
            <ul className="-mx-2 divide-y divide-line">
              {list.data.items.map(({ item, stats, tuning }) => (
                <li key={`${item.kind}-${item.id}`}>
                  <button type="button" onClick={() => onOpen(item)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-slate-50 cursor-pointer">
                    <Thumb item={item} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-navy">{item.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
                        <span>{KIND_LABELS[item.kind]} · {formatDay(item.published_on)}</span>
                        {tuning.custom_ranges && <Tag tone="navy">Own ranges</Tag>}
                        {tuning.manual_days > 0 && <Tag tone="accent">{tuning.manual_days} {tuning.manual_days === 1 ? 'day' : 'days'} manual</Tag>}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-black text-navy">{formatNumber(stats.views)}</div>
                      <div className="text-[11px] font-medium text-slate-400">{item.kind === 'ad' ? 'impressions' : 'views'}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                  </button>
                </li>
              ))}
            </ul>
            {list.data.meta && list.data.meta.total > PER_PAGE && (
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                <span className="text-xs font-medium text-slate-400">
                  Page {list.data.meta.current_page} of {list.data.meta.last_page} · {formatNumber(list.data.meta.total)} items
                </span>
                <div className="flex gap-1.5">
                  <PageButton disabled={page <= 1} onClick={() => setPage(page - 1)} label="Previous page"><ChevronLeft className="h-4 w-4" /></PageButton>
                  <PageButton disabled={!list.data.meta.has_more} onClick={() => setPage(page + 1)} label="Next page"><ChevronRight className="h-4 w-4" /></PageButton>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function PageButton({ disabled, onClick, label, children }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={label} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-navy disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
      {children}
    </button>
  );
}
