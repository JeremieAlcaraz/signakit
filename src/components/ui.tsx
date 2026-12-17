import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useEffect, useId } from 'react';
import { X } from 'lucide-react';

/* Petite boîte à outils façon shadcn, branchée sur les tokens --ui-* de Mimi Compo. */

export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary: 'bg-strong text-canvas hover:opacity-90',
  secondary: 'bg-surface text-ink shadow-ui hover:shadow-ui-hover hover:bg-surface-2',
  ghost: 'text-body hover:bg-hover hover:text-ink',
  danger: 'text-red-ink hover:bg-red-bg',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'icon' }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-ui font-medium whitespace-nowrap transition-all duration-150 ease-ui',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40',
        '[&_svg]:size-3.5',
        size === 'sm' && 'h-7 px-2.5 text-xs',
        size === 'md' && 'h-8 px-3 text-[13px]',
        size === 'icon' && 'size-7',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn('rounded-ui-xl bg-surface shadow-ui', className)}>{children}</section>;
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-sm">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const width = (className?: string) => (/(^|\s)w-/.test(className ?? '') ? '' : 'w-full');

const fieldBase =
  'rounded-ui bg-surface px-2.5 text-[13px] text-ink shadow-ui placeholder:text-faint transition-shadow focus:outline-none focus:shadow-[0_0_0_1px_var(--ui-accent-edge),0_0_0_3px_var(--ui-accent-soft)]';

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-xs font-medium text-body">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, width(className), 'h-8', className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, width(className), 'min-h-16 py-2 leading-relaxed', className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldBase, width(className), 'h-8 cursor-pointer pr-7', className)} {...props} />;
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-ui-pill p-0.5 transition-colors duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        checked ? 'bg-accent' : 'bg-line-strong'
      )}
    >
      <span className={cn('block size-4 rounded-ui-pill bg-white shadow-ui-hover transition-transform duration-200 ease-ui', checked && 'translate-x-4')} />
    </button>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'accent' | 'green' | 'orange'; children: ReactNode }) {
  const tones = {
    neutral: 'bg-neutral-bg text-neutral-ink',
    accent: 'bg-accent-soft text-accent-ink',
    green: 'bg-green-bg text-green-ink',
    orange: 'bg-orange-bg text-orange-ink',
  };
  return <span className={cn('inline-flex h-5 items-center gap-1 rounded-ui-pill px-2 text-[11px] font-medium', tones[tone])}>{children}</span>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  full,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  onChange: (v: T) => void;
  full?: boolean;
}) {
  return (
    <div className={cn('rounded-ui bg-surface-2 p-0.5', full ? 'flex' : 'inline-flex')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-7 items-center justify-center gap-1.5 rounded-ui-sm px-2.5 text-xs font-medium whitespace-nowrap transition-all [&_svg]:size-3.5',
            full && 'flex-1',
            value === o.value ? 'bg-surface text-ink shadow-ui' : 'text-muted hover:text-ink'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-line px-5 py-5 last:border-b-0">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[13px]">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-scrim p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-ui-2xl bg-surface shadow-ui-pop">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm">{title}</h2>
          <Button size="icon" variant="ghost" aria-label="Fermer" onClick={onClose}>
            <X />
          </Button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
