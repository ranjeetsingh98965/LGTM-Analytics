import { useCallback, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { api } from '../api';
import { Button, Card, ErrorBox, Spinner, Switch, Tag, Thumb } from '../components/ui';
import { KIND_LABELS, fieldLabel, formatDateTime, formatDay } from '../labels';
import { toast } from '../toast';
import useLoad from '../useLoad';

const loadManual = () => api.get('/admin/insights/manual').then((res) => res.data);

/**
 * Everything with numbers typed in by hand. Ranges never change those numbers; switching an item off hands all
 * its days back to auto.
 */
export default function ManualScreen({ onOpen }) {
  const list = useLoad(loadManual);
  const [releasing, setReleasing] = useState(null);

  const release = useCallback(async (entry) => {
    const name = entry.item.kind === 'audience' ? 'the audience' : `“${entry.item.title}”`;
    if (!window.confirm(`Hand ${name} back to auto? Its ${entry.manual_days} typed-in ${entry.manual_days === 1 ? 'day goes' : 'days go'} back to generated numbers.`)) return;
    setReleasing(`${entry.item.kind}-${entry.item.id}`);
    try {
      await api.del(`/admin/insights/items/${entry.item.kind}/${entry.item.id}/manual`);
      list.setData(list.data.filter((other) => other !== entry));
      toast('Back to auto');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setReleasing(null);
    }
  }, [list]);

  const releaseAll = async () => {
    if (!window.confirm('Hand every item back to auto? All typed-in numbers are dropped.')) return;
    try {
      await api.del('/admin/insights/manual');
      list.setData([]);
      toast('Everything is back to auto');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  if (!list.data) return list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : <Spinner />;

  return (
    <Card
      title={`Manually edited (${list.data.length})`}
      subtitle="Numbers here were typed in and stay exactly as typed, whatever the ranges say. Switch one off to hand it back to auto."
      action={list.data.length > 0 && <Button tone="danger" onClick={releaseAll}>All back to auto</Button>}
    >
      {list.data.length === 0 ? (
        <p className="py-10 text-center text-sm font-medium text-slate-400">Nothing is edited by hand. Everything follows the ranges.</p>
      ) : (
        <ul className="-mx-2 divide-y divide-line">
          {list.data.map((entry) => {
            const { item } = entry;
            const key = `${item.kind}-${item.id}`;
            return (
              <li key={key} className="flex items-center gap-3 px-2 py-3">
                <button type="button" onClick={() => onOpen(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer group">
                  <Thumb item={item} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-navy group-hover:underline">{item.kind === 'audience' ? 'Audience (whole website)' : item.title || 'Untitled'}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
                      <span>{KIND_LABELS[item.kind]}</span>
                      <Tag tone="accent">{entry.manual_days} {entry.manual_days === 1 ? 'day' : 'days'}</Tag>
                      {!entry.is_published && <Tag tone="red">No longer published</Tag>}
                      <span>{entry.first_date === entry.last_date ? formatDay(entry.first_date) : `${formatDay(entry.first_date)} – ${formatDay(entry.last_date)}`}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] font-medium text-slate-400">
                      {entry.fields.map((field) => fieldLabel(field, item.kind)).join(', ')}
                      {entry.last_edited_by && ` · ${entry.last_edited_by}, ${formatDateTime(entry.last_edited_at)}`}
                    </div>
                  </div>
                  <ChevronRight className="hidden sm:block h-4 w-4 shrink-0 text-slate-300" />
                </button>
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <Switch checked label="Manual" disabled={releasing === key} onChange={() => release(entry)} />
                  <span className="text-[10px] font-bold text-accent">Manual</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
