import { useCallback, useState } from 'react';
import { ArrowLeft, Lock, RotateCcw, Undo2, X } from 'lucide-react';
import { api } from '../api';
import RangeEditor, { RangeSummary } from '../components/RangeEditor';
import { Button, Card, ErrorBox, NumberBox, SaveBar, SelectBox, Spinner, Switch, Tag, TextBox, Thumb } from '../components/ui';
import { KIND_LABELS, fieldLabel, formatDay, formatNumber, formatWeekday, rangesAreValid, rangesToNumbers } from '../labels';
import { toast } from '../toast';
import useLoad from '../useLoad';

const PERIODS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

/** A day's number for a field as the panel edits it (the API sends average seconds as avg_time_seconds). */
const valueOf = (day, field) => (field === 'avg_seconds' ? day.avg_time_seconds : day[field]);

/**
 * One item (or the audience): its own ranges, totals spread over a run of days, and every day's numbers, where
 * typed-in numbers are marked and can be handed back to auto one by one or all together.
 */
export default function ItemEditor({ target, kinds, onBack }) {
  const meta = kinds.find((entry) => entry.kind === target.kind);
  const [period, setPeriod] = useState('30d');
  const [version, setVersion] = useState(0);
  const path = `/admin/insights/items/${target.kind}/${target.id}`;

  const load = useCallback(() => api.get(path, { period }).then((res) => res.data), [path, period]);
  const report = useLoad(load);
  const { setData } = report;

  /** A save answers with the fresh page: show it and reset the forms. */
  const replace = useCallback((data) => {
    setData(data);
    setVersion((count) => count + 1);
  }, [setData]);

  const releaseAll = async () => {
    if (!window.confirm('Hand every typed-in day of this item back to auto?')) return;
    try {
      await api.del(`${path}/manual`);
      report.reload();
      setVersion((count) => count + 1);
      toast('Back to auto');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const data = report.data;
  const isAudience = target.kind === 'audience';
  const item = isAudience ? { kind: 'audience', title: 'Audience (whole website)' } : data?.item ?? target;
  const manualDays = data ? data.days.filter((day) => day.manual_fields.length > 0).length : 0;

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-black text-navy hover:text-accent cursor-pointer">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-4">
          <Thumb item={item} className="h-16 w-16" />
          <div className="min-w-0">
            <h1 className="text-lg font-black leading-snug text-navy">{item.title}</h1>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              {isAudience ? 'Visitors, follows, unfollows and website activity' : `${KIND_LABELS[item.kind]} · ${item.kind === 'ad' ? 'runs' : 'posted'} ${formatDay(item.published_on)}${item.ends_on ? ` – ${formatDay(item.ends_on)}` : ''}`}
            </p>
            {data && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.tuning.custom_ranges && <Tag tone="navy">Own ranges</Tag>}
                {data.tuning.manual_days > 0 ? <Tag tone="accent">{data.tuning.manual_days} {data.tuning.manual_days === 1 ? 'day' : 'days'} manual</Tag> : <Tag tone="green">All auto</Tag>}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-end gap-2">
          <SelectBox label="Days shown" value={period} onChange={setPeriod} options={PERIODS} className="w-40" />
          {data?.tuning.manual_days > 0 && <Button tone="danger" onClick={releaseAll}><Undo2 className="h-4 w-4" /> All auto</Button>}
        </div>
      </div>

      {!data && (report.error ? <ErrorBox message={report.error} onRetry={report.reload} /> : <Spinner />)}

      {data && (
        <div className={`space-y-4 ${report.loading ? 'opacity-60 transition-opacity' : ''}`}>
          <Totals key={`totals-${version}-${period}`} data={data} meta={meta} kind={target.kind} />

          {!isAudience && <OwnRanges key={`ranges-${version}`} data={data} meta={meta} path={path} period={period} onSaved={replace} />}

          <TotalsSpread key={`spread-${version}-${period}`} data={data} meta={meta} kind={target.kind} path={path} period={period} onSaved={replace} />

          <DayGrid key={`days-${version}-${period}`} data={data} meta={meta} kind={target.kind} path={path} period={period} onSaved={replace} manualDays={manualDays} />
        </div>
      )}
    </div>
  );
}

/** The period's totals, so the effect of an edit shows straight away. */
function Totals({ data, meta, kind }) {
  return (
    <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
      {meta.count_fields.map((field) => (
        <div key={field} className="min-w-[130px] shrink-0 rounded-2xl border border-line bg-white px-4 py-3">
          <div className="text-[11px] font-bold text-slate-500">{fieldLabel(field, kind)}</div>
          <div className="mt-0.5 text-lg font-black text-navy">{formatNumber(data.totals[field])}</div>
        </div>
      ))}
    </div>
  );
}

/** Ranges for this item only, or the kind's ranges. */
function OwnRanges({ data, meta, path, period, onSaved }) {
  const hasOwn = data.tuning.custom_ranges !== null;
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const isEditing = hasOwn || draft !== null;
  const values = draft ?? data.tuning.ranges;

  const useDefaults = async (on) => {
    if (!on) {
      setDraft(data.tuning.ranges);
      return;
    }
    if (!hasOwn) {
      setDraft(null);
      return;
    }
    if (!window.confirm(`Drop this item's own ranges and follow the ${meta.label} ranges again?`)) return;
    setBusy(true);
    try {
      const res = await api.put(`${path}/ranges`, { period, ranges: null });
      onSaved(res.data);
      toast(`Now follows the ${meta.label} ranges`);
    } catch (error) {
      toast(error.message, 'error');
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await api.put(`${path}/ranges`, { period, ranges: rangesToNumbers(values) });
      onSaved(res.data);
      toast('Ranges for this item saved');
    } catch (error) {
      toast(error.message, 'error');
      setBusy(false);
    }
  };

  return (
    <Card
      title="Ranges"
      subtitle={isEditing ? 'This item gets its own ranges. Typed-in days stay as they are.' : `Follows the ${meta.label} ranges. Switch off to give it its own.`}
      action={(
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
          Use {meta.label} ranges
          <Switch checked={!isEditing} onChange={useDefaults} disabled={busy} label={`Use ${meta.label} ranges`} />
        </label>
      )}
    >
      {isEditing
        ? <RangeEditor kind={meta.kind} ranges={meta.ranges} values={values} onChange={setDraft} />
        : <RangeSummary kind={meta.kind} ranges={meta.ranges} values={values} />}
      {isEditing && (
        <div className="mt-4 flex justify-end gap-2">
          {draft !== null && <Button tone="ghost" onClick={() => setDraft(null)}>Cancel</Button>}
          <Button tone="accent" busy={busy} disabled={draft === null || !rangesAreValid(values)} onClick={save}>Save ranges</Button>
        </div>
      )}
    </Card>
  );
}

/** A total for a run of days, spread over them the way they already rise and fall, and locked. */
function TotalsSpread({ data, meta, kind, path, period, onSaved }) {
  const lifeStart = kind === 'audience' || !data.item ? data.period.from : [data.period.from, data.item.published_on].sort().at(-1);
  const lifeEnd = data.item?.ends_on ? [data.period.to, data.item.ends_on].sort()[0] : data.period.to;
  const [from, setFrom] = useState(lifeStart);
  const [to, setTo] = useState(lifeEnd);
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);

  const filled = Object.entries(values).filter(([, value]) => value !== '' && value !== undefined);
  const isValid = filled.length > 0 && from && to && from <= to;

  const apply = async () => {
    setBusy(true);
    try {
      const res = await api.put(`${path}/totals`, { period, from, to, ...Object.fromEntries(filled.map(([field, value]) => [field, Number(value)])) });
      onSaved(res.data);
      toast('Totals spread over the days and locked');
    } catch (error) {
      toast(error.message, 'error');
      setBusy(false);
    }
  };

  return (
    <Card title="Set totals for a run of days" subtitle="Say how many in total between two dates; they are spread over those days and stay fixed. Leave a box empty to keep it as it is.">
      <div className="flex flex-wrap items-end gap-2">
        <TextBox label="From" type="date" value={from} onChange={setFrom} className="w-40" />
        <TextBox label="To" type="date" value={to} onChange={setTo} className="w-40" />
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        {meta.count_fields.map((field) => (
          <NumberBox key={field} label={fieldLabel(field, kind)} value={values[field]} onChange={(value) => setValues((before) => ({ ...before, [field]: value }))} step="1" className="w-32" />
        ))}
        <Button tone="accent" busy={busy} disabled={!isValid} onClick={apply}>Apply</Button>
      </div>
    </Card>
  );
}

/**
 * Every day of the item's life in the period, newest first. Typed-in numbers are orange and stay put; × or the
 * row's switch hands them back to auto when saved.
 */
function DayGrid({ data, meta, kind, path, period, onSaved, manualDays }) {
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const fields = meta.day_fields;

  const days = data.days
    .filter((day) => !data.item || (day.date >= data.item.published_on && (!data.item.ends_on || day.date <= data.item.ends_on)))
    .reverse();

  const change = (date, field, value) => setEdits((before) => ({ ...before, [date]: { ...before[date], [field]: value } }));
  const undo = (date, field) => setEdits((before) => {
    const row = { ...before[date] };
    delete row[field];
    const next = { ...before, [date]: row };
    if (Object.keys(row).length === 0) delete next[date];
    return next;
  });
  const rowToAuto = (day) => setEdits((before) => ({
    ...before,
    [day.date]: { ...before[day.date], ...Object.fromEntries(day.manual_fields.map((field) => [field, null])) },
  }));

  const count = Object.values(edits).reduce((sum, row) => sum + Object.keys(row).length, 0);

  const save = async () => {
    setBusy(true);
    try {
      const payload = Object.entries(edits).map(([date, row]) => ({
        date,
        ...Object.fromEntries(Object.entries(row).map(([field, value]) => [field, value === null || value === '' ? null : Number(value)])),
      }));
      const res = await api.put(`${path}/days`, { period, days: payload });
      onSaved(res.data);
      toast('Saved. Typed numbers stay as they are until set back to auto');
    } catch (error) {
      toast(error.message, 'error');
      setBusy(false);
    }
  };

  return (
    <Card
      title="Day by day"
      subtitle="Type over any number to fix it. Orange numbers are typed in and never change with the ranges; × sets one back to auto, and a row's switch sets the whole day back."
      action={manualDays > 0 && <Tag tone="accent">{manualDays} manual {manualDays === 1 ? 'day' : 'days'} shown</Tag>}
    >
      <div className="-mx-4 sm:-mx-5 overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] font-bold text-slate-500">
              <th className="sticky left-0 z-10 bg-white px-4 sm:px-5 py-2">Day</th>
              {fields.map((field) => <th key={field} className="px-1.5 py-2">{fieldLabel(field, kind)}</th>)}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => {
              const rowEdits = edits[day.date] || {};
              const isManual = day.manual_fields.some((field) => rowEdits[field] !== null);
              return (
                <tr key={day.date} className="border-b border-line/70 last:border-0">
                  <td className="sticky left-0 z-10 bg-white px-4 sm:px-5 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-24 whitespace-nowrap text-xs font-bold text-navy">{formatWeekday(day.date)}</span>
                      {day.manual_fields.length > 0 && (
                        <Switch checked={isManual} onChange={() => (isManual ? rowToAuto(day) : day.manual_fields.forEach((field) => undo(day.date, field)))} label="Manual" />
                      )}
                    </div>
                  </td>
                  {fields.map((field) => (
                    <Cell
                      key={field}
                      value={valueOf(day, field)}
                      isManual={day.manual_fields.includes(field)}
                      edit={rowEdits[field]}
                      onChange={(value) => change(day.date, field, value)}
                      onAuto={() => change(day.date, field, null)}
                      onUndo={() => undo(day.date, field)}
                    />
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {days.length === 0 && <p className="py-8 text-center text-sm font-medium text-slate-400">No days in this period.</p>}

      <SaveBar count={count} onSave={save} onDiscard={() => setEdits({})} busy={busy} />
    </Card>
  );
}

/** One number in the grid: plain when generated, orange when typed in, outlined while changed and not saved. */
function Cell({ value, isManual, edit, onChange, onAuto, onUndo }) {
  const hasEdit = edit !== undefined;
  const toAuto = hasEdit && edit === null;
  const shown = hasEdit ? (edit ?? '') : value;

  let tone = 'border-transparent bg-transparent text-slate-600 hover:border-line';
  if (isManual && !hasEdit) tone = 'border-accent/30 bg-accent/10 text-accent font-black';
  if (hasEdit) tone = 'border-navy bg-white text-navy font-black';
  if (toAuto) tone = 'border-dashed border-slate-300 bg-slate-50 text-slate-400';

  return (
    <td className="px-1 py-1">
      <div className="relative">
        {isManual && !hasEdit && <Lock className="pointer-events-none absolute left-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-accent" />}
        <input
          type="number"
          inputMode="decimal"
          step="any"
          value={toAuto ? '' : shown}
          placeholder={toAuto ? 'auto' : ''}
          onChange={(event) => onChange(event.target.value)}
          className={`w-24 rounded-lg border py-1.5 pr-6 text-right text-[13px] font-semibold focus:outline-none focus:border-navy ${isManual && !hasEdit ? 'pl-5' : 'pl-2'} ${tone}`}
        />
        {isManual && !hasEdit && (
          <button type="button" onClick={onAuto} title="Back to auto" className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-0.5 text-accent/70 hover:bg-accent/10 hover:text-accent cursor-pointer">
            <X className="h-3 w-3" />
          </button>
        )}
        {hasEdit && (
          <button type="button" onClick={onUndo} title="Undo" className="absolute right-1 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-navy cursor-pointer">
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>
    </td>
  );
}
