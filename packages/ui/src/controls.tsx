import { type ComponentProps, type ReactNode, useId } from 'react';

const buttonStyles = {
  primary: 'bg-brand text-white hover:bg-brand-strong',
  outline: 'border border-brand bg-surface text-brand hover:bg-brand-soft',
  accent: 'bg-accent text-white hover:bg-accent-strong',
  danger: 'border border-danger bg-surface text-danger hover:bg-danger-soft',
};

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof buttonStyles;
}

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

interface FieldText {
  label: string;
  hint?: string;
  error?: string;
}

const inputStyle =
  'w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 aria-invalid:border-danger';

function FieldFrame({
  id,
  label,
  hint,
  error,
  children,
}: FieldText & { id: string; children: ReactNode }) {
  const note = error ?? hint;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-ink-soft">
        {label}
      </label>
      {children}
      {note && (
        <p id={`${id}-note`} className={`text-xs ${error ? 'text-danger' : 'text-ink-soft'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

const inputProps = (id: string, { hint, error }: Pick<FieldText, 'hint' | 'error'>) => ({
  id,
  className: inputStyle,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': hint || error ? `${id}-note` : undefined,
});

export function Field({ label, hint, error, ...props }: FieldText & ComponentProps<'input'>) {
  const id = useId();
  return (
    <FieldFrame {...{ id, label, hint, error }}>
      <input {...inputProps(id, { hint, error })} {...props} />
    </FieldFrame>
  );
}

export function TextArea({ label, hint, error, ...props }: FieldText & ComponentProps<'textarea'>) {
  const id = useId();
  return (
    <FieldFrame {...{ id, label, hint, error }}>
      <textarea {...inputProps(id, { hint, error })} {...props} />
    </FieldFrame>
  );
}

export function Select({ label, hint, error, ...props }: FieldText & ComponentProps<'select'>) {
  const id = useId();
  return (
    <FieldFrame {...{ id, label, hint, error }}>
      <select {...inputProps(id, { hint, error })} {...props} />
    </FieldFrame>
  );
}

const toneStyles = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

export type Tone = keyof typeof toneStyles;

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`rounded px-2 py-1 text-xs font-semibold ${toneStyles[tone]}`}>
      {children}
    </span>
  );
}

export function Notice({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`rounded-lg px-4 py-3 text-sm ${toneStyles[tone]}`}
    >
      {children}
    </p>
  );
}

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`rounded-xl bg-surface p-6 ${className}`} {...props} />;
}
