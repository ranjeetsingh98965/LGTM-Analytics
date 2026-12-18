import { useState } from 'react';
import { Plus, Shuffle, Trash2 } from 'lucide-react';
import { Button, Card, NumberBox, SaveBar, SelectBox, TextBox } from '../components/ui';
import { BOOST_TARGETS, VOLUME_GROUPS, formatDay, todayIso } from '../labels';
import { toast } from '../toast';

const FIELDS = ['weekend_factor', 'weekly_growth', 'freshness', 'volume', 'boosts'];

const pick = (settings) => Object.fromEntries(FIELDS.map((field) => [field, settings[field]]));

function addDays(iso, days) {
  const [year, month, date] = iso.split('-').map(Number);
  const result = new Date(year, month - 1, date + days);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
}

/** Knobs that move everything at once: volume per group, weekends, growth, freshness, boosts and the reshuffle. */
export default function OverallScreen({ data, onSave }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const values = draft ?? pick(data.settings);
  const set = (field, value) => setDraft({ ...values, [field]: value });

  const setBoost = (index, field, value) => set('boosts', values.boosts.map((boost, at) => (at === index ? { ...boost, [field]: value } : boost)));
  const addBoost = () => set('boosts', [...values.boosts, { from: todayIso(), to: addDays(todayIso(), 6), multiplier: 2, target: 'all' }]);
  const removeBoost = (index) => set('boosts', values.boosts.filter((_, at) => at !== index));

  const isValid = values.boosts.every((boost) => boost.from && boost.to && boost.from <= boost.to && boost.multiplier !== '')
    && Object.values(values.volume).every((value) => value !== '');

  const save = async () => {
    setBusy(true);
    try {
      await onSave({
        weekend_factor: Number(values.weekend_factor),
        weekly_growth: Number(values.weekly_growth),
        freshness: Number(values.freshness),
        volume: Object.fromEntries(Object.entries(values.volume).map(([group, value]) => [group, Number(value)])),
        boosts: values.boosts.map((boost) => ({ ...boost, multiplier: Number(boost.multiplier) })),
      });
      setDraft(null);
      toast('Saved');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const reshuffle = async () => {
    if (!window.confirm('Reshuffle every generated number? Numbers typed in by hand stay as they are.')) return;
    try {
      await onSave({ seed: Math.floor(Math.random() * 2_000_000_000) + 1 });
      toast('Every generated number was reshuffled');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <Card title="Volume" subtitle="Scale every number of a group at once. 100% keeps the ranges as they are, 200% doubles them, 50% halves them.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {VOLUME_GROUPS.map((group) => (
            <div key={group.value} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
              <div>
                <div className="text-sm font-bold text-navy">{group.label}</div>
                <div className="text-xs font-medium text-slate-400">{group.help}</div>
              </div>
              <NumberBox value={values.volume[group.value]} onChange={(value) => set('volume', { ...values.volume, [group.value]: value })} suffix="%" className="w-24" />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Shape over time">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Knob label="Weekends" help="Saturday and Sunday compared with weekdays. 115% means 15% more." value={values.weekend_factor} onChange={(value) => set('weekend_factor', value)} />
          <Knob label="Weekly growth" help="How much numbers grow each week; earlier weeks get less. Can be negative." value={values.weekly_growth} onChange={(value) => set('weekly_growth', value)} />
          <Knob label="Fade after posting" help="How much new videos and articles drop after their first days. 0% keeps them flat." value={values.freshness} onChange={(value) => set('freshness', value)} />
        </div>
      </Card>

      <Card
        title="Boosts"
        subtitle="Multiply numbers between two dates: 2× doubles them, 0.5× halves them."
        action={<Button tone="ghost" onClick={addBoost}><Plus className="h-4 w-4" /> Add boost</Button>}
      >
        {values.boosts.length === 0 ? (
          <p className="py-4 text-center text-sm font-medium text-slate-400">No boosts. Add one to push a week or a campaign up.</p>
        ) : (
          <div className="space-y-3">
            {values.boosts.map((boost, index) => (
              <div key={index} className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_110px_150px_auto] items-end gap-2 rounded-xl border border-line p-3">
                <TextBox label="From" type="date" value={boost.from} onChange={(value) => setBoost(index, 'from', value)} />
                <TextBox label="To" type="date" value={boost.to} onChange={(value) => setBoost(index, 'to', value)} />
                <NumberBox label="Times" value={boost.multiplier} onChange={(value) => setBoost(index, 'multiplier', value)} suffix="×" className="w-full" />
                <SelectBox label="For" value={boost.target || 'all'} onChange={(value) => setBoost(index, 'target', value)} options={BOOST_TARGETS} />
                <button type="button" onClick={() => removeBoost(index)} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 cursor-pointer" aria-label="Remove boost">
                  <Trash2 className="h-4 w-4" />
                </button>
                {boost.from > boost.to && <p className="col-span-full text-xs font-bold text-red-500">The end date is before the start date.</p>}
                {boost.from <= boost.to && <p className="col-span-full text-xs font-medium text-slate-400">{formatDay(boost.from)} – {formatDay(boost.to)}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Reshuffle" subtitle="Gives every generated number a new random draw within its range. Typed-in numbers stay.">
        <Button tone="ghost" onClick={reshuffle}><Shuffle className="h-4 w-4" /> Reshuffle all numbers</Button>
      </Card>

      <SaveBar count={draft ? 1 : 0} label="Unsaved changes" onSave={save} onDiscard={() => setDraft(null)} busy={busy} disabled={!isValid} />
    </div>
  );
}

function Knob({ label, help, value, onChange }) {
  return (
    <div>
      <NumberBox label={label} value={value} onChange={onChange} suffix="%" className="w-full" />
      <p className="mt-1 text-xs font-medium text-slate-400">{help}</p>
    </div>
  );
}
