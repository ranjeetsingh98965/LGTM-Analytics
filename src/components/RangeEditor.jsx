import { rangeLabel } from '../labels';
import { NumberBox } from './ui';

/**
 * Min and max boxes for each of a kind's ranges. `values` maps each range to `{min, max}`; a max below its min is
 * marked in red.
 */
export default function RangeEditor({ kind, ranges, values, onChange, disabled = false }) {
  return (
    <div className="divide-y divide-line">
      {ranges.map((range) => {
        const [label, unit] = rangeLabel(range, kind);
        const value = values?.[range] ?? { min: '', max: '' };
        const isInvalid = value.min !== '' && value.max !== '' && Number(value.max) < Number(value.min);
        const update = (end) => (typed) => onChange({ ...values, [range]: { ...value, [end]: typed } });

        return (
          <div key={range} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-bold text-navy">{label}</div>
              {unit && <div className="text-xs font-medium text-slate-400">{unit}</div>}
              {isInvalid && <div className="text-xs font-bold text-red-500">Max can't be below min</div>}
            </div>
            <div className="flex items-end gap-2">
              <NumberBox label="Min" value={value.min} onChange={update('min')} disabled={disabled} invalid={isInvalid} />
              <span className="pb-2 text-slate-300">–</span>
              <NumberBox label="Max" value={value.max} onChange={update('max')} disabled={disabled} invalid={isInvalid} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The ranges in one wrapped line, for an item that follows its kind's ranges. */
export function RangeSummary({ kind, ranges, values }) {
  const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
  return (
    <div className="flex flex-wrap gap-1.5">
      {ranges.map((range) => {
        const [label, unit] = rangeLabel(range, kind);
        const value = values?.[range];
        if (!value) return null;
        return (
          <span key={range} className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-500">
            {label} <span className="font-black text-navy">{number.format(value.min)}–{number.format(value.max)}{unit.startsWith('%') ? '%' : unit === 'seconds' ? 's' : ''}</span>
          </span>
        );
      })}
    </div>
  );
}
