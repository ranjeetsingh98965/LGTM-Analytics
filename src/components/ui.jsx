import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, CirclePlay, FileText, LoaderCircle, Megaphone, RefreshCw, Users } from 'lucide-react';
import { onToast } from '../toast';

/** White panel with a title row. */
export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-line bg-white ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 sm:px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-black text-navy">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs font-medium text-slate-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="px-4 sm:px-5 py-4">{children}</div>
    </section>
  );
}

const BUTTON_TONES = {
  primary: 'bg-navy text-white hover:bg-navy/90',
  accent: 'bg-accent text-white hover:bg-accent/90',
  ghost: 'border border-line bg-white text-navy hover:border-slate-300',
  danger: 'border border-red-200 bg-white text-red-600 hover:bg-red-50',
};

export function Button({ tone = 'primary', busy = false, disabled, className = '', children, ...props }) {
  return (
    <button
      type="button"
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${BUTTON_TONES[tone]} ${className}`}
      {...props}
    >
      {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** A number box with a small label above it. */
export function NumberBox({ label, value, onChange, disabled, invalid, step = 'any', className = 'w-28', suffix }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1 block text-[11px] font-bold text-slate-500">{label}</span>}
      <span className="relative block">
        <input
          type="number"
          inputMode="decimal"
          step={step}
          value={value ?? ''}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full rounded-lg border bg-white px-2.5 py-2 text-sm font-semibold text-navy focus:outline-none disabled:bg-slate-50 disabled:text-slate-400 ${
            invalid ? 'border-red-400 focus:border-red-500' : 'border-line focus:border-navy'
          } ${suffix ? 'pr-8' : ''}`}
        />
        {suffix && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{suffix}</span>}
      </span>
    </label>
  );
}

/** A text or date box with a label. */
export function TextBox({ label, type = 'text', value, onChange, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1 block text-[11px] font-bold text-slate-500">{label}</span>}
      <input
        type={type}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm font-semibold text-navy focus:outline-none focus:border-navy"
        {...props}
      />
    </label>
  );
}

/** An on/off switch. */
export function Switch({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${checked ? 'bg-accent' : 'bg-slate-300'}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5.5' : 'translate-x-0.5'}`} />
    </button>
  );
}

/** Round choice buttons. */
export function Chips({ options, value, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
            value === option.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-slate-600 hover:border-slate-300'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** A plain dropdown. */
export function SelectBox({ label, value, onChange, options, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1 block text-[11px] font-bold text-slate-500">{label}</span>}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm font-semibold text-navy focus:outline-none focus:border-navy cursor-pointer"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

const KIND_ICONS = { short: CirclePlay, long: CirclePlay, article: FileText, ad: Megaphone, audience: Users };

/** An item's picture, or an icon when it has none. */
export function Thumb({ item, className = 'h-11 w-11' }) {
  const [failed, setFailed] = useState(false);
  const Icon = KIND_ICONS[item?.kind] || FileText;
  if (!item?.thumbnail_url || failed) {
    return (
      <span className={`${className} flex shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400`}>
        <Icon className="h-5 w-5" />
      </span>
    );
  }
  return <img src={item.thumbnail_url} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} shrink-0 rounded-lg bg-slate-100 object-cover`} />;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16 text-slate-400">
      <LoaderCircle className="h-7 w-7 animate-spin" />
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-6 text-center">
      <p className="text-sm font-bold text-red-600">{message}</p>
      {onRetry && (
        <Button tone="ghost" className="mt-3" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Try again
        </Button>
      )}
    </div>
  );
}

/** A coloured tag. */
export function Tag({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    accent: 'bg-accent/10 text-accent',
    navy: 'bg-navy/10 text-navy',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-600',
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${tones[tone]}`}>{children}</span>;
}

/** Messages from toast(), stacked at the bottom. */
export function Toaster() {
  const [messages, setMessages] = useState([]);

  useEffect(() => onToast((message) => {
    setMessages((before) => [...before, message]);
    setTimeout(() => setMessages((before) => before.filter((item) => item.id !== message.id)), 3500);
  }), []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {messages.map((message) => {
        const Icon = message.tone === 'error' ? CircleAlert : CircleCheck;
        return (
          <div key={message.id} className={`flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-xl ${message.tone === 'error' ? 'bg-red-600' : 'bg-navy'}`}>
            <Icon className="h-4 w-4 shrink-0" /> {message.message}
          </div>
        );
      })}
    </div>
  );
}

/** A bar stuck to the bottom while there are unsaved changes. */
export function SaveBar({ count, label, onSave, onDiscard, busy, disabled }) {
  if (!count) return null;
  return (
    <div className="sticky bottom-3 z-30 mt-4">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl bg-navy px-4 py-3 text-white shadow-2xl">
        <span className="text-sm font-bold">{label || `${count} unsaved ${count === 1 ? 'change' : 'changes'}`}</span>
        <div className="flex gap-2">
          <button type="button" onClick={onDiscard} className="rounded-xl px-3 py-2 text-sm font-bold text-white/70 hover:text-white cursor-pointer">Discard</button>
          <Button tone="accent" busy={busy} disabled={disabled} onClick={onSave}>Save</Button>
        </div>
      </div>
    </div>
  );
}
