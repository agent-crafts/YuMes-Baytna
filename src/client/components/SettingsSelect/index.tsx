import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';

type Option = { value: string; label: string; icon?: ReactNode };

export function SettingsSelect({ label, icon, value, options, onChange, subtitle }: {
  label: string;
  subtitle?: string;
  icon: ReactNode;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="settings-row settings-select-row">
      <span className="settings-select-label" id={id + '-label'}>{icon}<span className="settings-label-text"><span>{label}</span>{subtitle && <small>{subtitle}</small>}</span></span>
      <div className="settings-select" ref={root} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <button type="button" ref={trigger} className="settings-select-trigger"
          aria-labelledby={id + '-label ' + id + '-value'} aria-expanded={open} aria-controls={id}
          onClick={() => setOpen(!open)}>
          <span className="settings-option-icon">{selected?.icon}</span>
          <span id={id + '-value'}>{selected?.label}</span>
          <ChevronDown size={15} className={open ? 'settings-chevron is-open' : 'settings-chevron'} aria-hidden="true" />
        </button>
        {open && <div id={id} className="settings-select-options" role="group" aria-labelledby={id + '-label'}>
          {options.map((option) => <button type="button" key={option.value}
            aria-pressed={value === option.value}
            onClick={() => { onChange(option.value); setOpen(false); trigger.current?.focus(); }}>
            <span className="settings-option-icon">{option.icon}</span>
            <span>{option.label}</span>
            {value === option.value && <Check size={16} className="settings-check" aria-hidden="true" />}
          </button>)}
        </div>}
      </div>
    </div>
  );
}

export function CountryFlag({ country }: { country: 'eg' | 'gb' }) {
  return (
    <svg className="settings-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
      {country === 'eg' ? <>
        <path fill="#ce1126" d="M0 0h30v7H0z" />
        <path fill="#fff" d="M0 7h30v6H0z" />
        <path fill="#111" d="M0 13h30v7H0z" />
        <path fill="#bd9836" d="m15 7 2 2-1 4h-2l-1-4z" />
      </> : <>
        <path fill="#21468b" d="M0 0h30v20H0z" />
        <path stroke="#fff" strokeWidth="4" d="m0 0 30 20M30 0 0 20" />
        <path stroke="#c8102e" strokeWidth="1.5" d="m0 0 30 20M30 0 0 20" />
        <path stroke="#fff" strokeWidth="7" d="M15 0v20M0 10h30" />
        <path stroke="#c8102e" strokeWidth="4" d="M15 0v20M0 10h30" />
      </>}
    </svg>
  );
}
