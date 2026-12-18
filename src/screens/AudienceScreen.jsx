import { useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { Button, Card, NumberBox, SaveBar } from '../components/ui';
import { BREAKDOWNS, formatNumber } from '../labels';
import { toast } from '../toast';

/** Followers right now, who they are and where visitors come from. */
export default function AudienceScreen({ data, onSave, onEditDays }) {
  const saved = data.settings.audience;
  const [followers, setFollowers] = useState(null);
  const [breakdowns, setBreakdowns] = useState({});
  const [busy, setBusy] = useState(false);

  const changed = (followers !== null ? 1 : 0) + Object.keys(breakdowns).length;
  const listOf = (key) => breakdowns[key] ?? saved.breakdowns[key];
  const setList = (key, rows) => setBreakdowns((before) => ({ ...before, [key]: rows }));

  const isValid = (followers === null || followers !== '')
    && Object.values(breakdowns).every((rows) => rows.length > 0 && rows.every((row) => row.name.trim() !== '' && row.share !== ''));

  const save = async () => {
    setBusy(true);
    try {
      await onSave({
        audience: {
          ...(followers !== null ? { followers: Number(followers) } : {}),
          ...(Object.keys(breakdowns).length
            ? { breakdowns: Object.fromEntries(Object.entries(breakdowns).map(([key, rows]) => [key, rows.map((row) => ({ name: row.name.trim(), share: Number(row.share) }))])) }
            : {}),
        },
      });
      setFollowers(null);
      setBreakdowns({});
      toast('Audience saved');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Followers right now" subtitle="Earlier days count back from this using each day's follows and unfollows.">
          <NumberBox value={followers ?? saved.followers} onChange={setFollowers} step="1" className="w-full sm:w-56" />
          <p className="mt-2 text-xs font-medium text-slate-400">Shows as {formatNumber(followers ?? saved.followers)} followers today.</p>
        </Card>

        <Card title="Day by day" subtitle="Type exact visitors, follows, unfollows or taps for any day. Typed numbers stay until you set them back to auto.">
          <Button tone="ghost" onClick={onEditDays}><CalendarDays className="h-4 w-4" /> Edit audience days</Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {BREAKDOWNS.map((breakdown) => (
          <BreakdownCard key={breakdown.key} breakdown={breakdown} rows={listOf(breakdown.key)} isChanged={Boolean(breakdowns[breakdown.key])} onChange={(rows) => setList(breakdown.key, rows)} />
        ))}
      </div>

      <SaveBar count={changed} onSave={save} onDiscard={() => { setFollowers(null); setBreakdowns({}); }} busy={busy} disabled={!isValid} />
    </div>
  );
}

function BreakdownCard({ breakdown, rows, isChanged, onChange }) {
  const total = rows.reduce((sum, row) => sum + (Number(row.share) || 0), 0);
  const setRow = (index, field, value) => onChange(rows.map((row, at) => (at === index ? { ...row, [field]: value } : row)));

  return (
    <Card
      title={`${breakdown.label}${isChanged ? ' •' : ''}`}
      subtitle={`Share of ${breakdown.of}, in percent`}
      action={<span className={`text-xs font-black ${Math.abs(total - 100) < 0.05 ? 'text-emerald-600' : 'text-amber-600'}`}>Total {Math.round(total * 10) / 10}%</span>}
    >
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              value={row.name}
              onChange={(event) => setRow(index, 'name', event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line px-2.5 py-2 text-sm font-semibold text-navy focus:outline-none focus:border-navy"
              aria-label="Name"
            />
            <NumberBox value={row.share} onChange={(value) => setRow(index, 'share', value)} suffix="%" className="w-24" />
            <button type="button" onClick={() => onChange(rows.filter((_, at) => at !== index))} disabled={rows.length <= 1} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-30 cursor-pointer" aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Button tone="ghost" onClick={() => onChange([...rows, { name: '', share: 0 }])} disabled={rows.length >= 30}>
          <Plus className="h-4 w-4" /> Add
        </Button>
        {Math.abs(total - 100) >= 0.05 && <span className="text-xs font-medium text-slate-400">Shares are scaled to add up to 100%.</span>}
      </div>
    </Card>
  );
}
