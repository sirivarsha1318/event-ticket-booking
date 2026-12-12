import type { ComponentProps, ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-[#f1fffc] to-[#ceeae5] text-ink hover:shadow-[0_0_28px_rgba(203,242,236,0.35)]',
  secondary: 'border border-mint/50 bg-[#ffffff0f] text-text hover:border-mint hover:bg-[#ffffff1a]',
  danger: 'border border-[#e8642fb3] bg-[#e8642f14] text-peach hover:bg-[#e8642f26]',
  ghost: 'text-muted hover:text-text hover:bg-white/5',
};
const sizes: Record<Size, string> = {
  sm: 'px-[22px] py-[11px] text-[13px]',
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-[18px] text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium transition',
        'disabled:cursor-not-allowed disabled:border disabled:border-[#ffffff24] disabled:bg-none disabled:bg-[#ffffff14] disabled:text-dim disabled:shadow-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Chip({ active, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        'rounded-full px-5 py-[11px] text-sm font-medium transition',
        active ? 'bg-mint text-ink' : 'border border-[#ffffff29] bg-[#ffffff0f] text-muted hover:border-white/40 hover:text-text',
        className,
      )}
      {...props}
    />
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'warn' | 'mint'; children: ReactNode }) {
  const tones = {
    neutral: 'border-[#ffffff3d] bg-[#ffffff14] text-muted',
    warn: 'border-[#e8642fb3] bg-[#0c0e14c7] text-peach',
    mint: 'border-mint/40 bg-mint/10 text-mint',
  };
  return <span className={cx('inline-block whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold', tones[tone])}>{children}</span>;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-[32px] border border-[#ffffff24] bg-[#0c0e149e] backdrop-blur-[24px]', className)}>{children}</div>;
}

const fieldClass =
  'w-full rounded-2xl border border-[#ffffff29] bg-[#ffffff0f] px-4 py-3.5 text-[15px] text-text placeholder:text-dim outline-none transition focus:border-mint/60';
const errorClass = 'border-error focus:border-error';

export function Field({ label, error, children }: { label: string; error?: boolean; children: ReactNode }) {
  return (
    <label className={cx('block space-y-2', error && 'text-error')}>
      <span className="text-[13px] text-muted">{label}</span>
      {children}
    </label>
  );
}

export function Input({ invalid, className, ...props }: ComponentProps<'input'> & { invalid?: boolean }) {
  return <input className={cx(fieldClass, invalid && errorClass, className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(fieldClass, 'appearance-none', className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldClass, 'min-h-28', className)} {...props} />;
}

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-error">
      {children}
    </p>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 rounded-full transition', checked ? 'bg-mint' : 'bg-white/15')}
    >
      <span className={cx('absolute top-1 h-5 w-5 rounded-full transition', checked ? 'left-6 bg-ink' : 'left-1 bg-text')} />
    </button>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16" aria-label="Loading">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-mint" />
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="mb-2 h-12 w-12 rounded-full bg-gradient-to-br from-orange-400/60 to-mint/60" />
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-dim">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </Card>
  );
}

export { cx };

/** Pill search field from the Figma "Search" component. */
export function SearchField({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cx('flex items-center gap-3 rounded-full border border-[#ffffff29] bg-[#ffffff0f] px-[22px] py-[15px] focus-within:border-mint/60', className)}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="7" cy="7" r="5.25" stroke="#cbf2ec" strokeWidth="1.5" />
        <path d="M11 11l3.5 3.5" stroke="#cbf2ec" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input className="w-full bg-transparent text-[15px] text-text outline-none placeholder:text-dim" {...props} />
    </div>
  );
}
