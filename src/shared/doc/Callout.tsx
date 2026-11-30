import type { ReactNode } from 'react';
import { TriangleAlert, CircleCheck, Info } from 'lucide-react';
import './callout.css';

type Tone = 'warn' | 'ok' | 'note';

const ICONS: Record<Tone, typeof Info> = {
  warn: TriangleAlert,
  ok: CircleCheck,
  note: Info,
};

interface CalloutProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
}

/** MDX 里用的提示块。<Warn>…</Warn> 会被映射成 tone="warn" */
export function Callout({ tone = 'note', title, children }: CalloutProps) {
  const Icon = ICONS[tone];
  return (
    <div className={`callout callout-${tone}`}>
      <Icon size={15} aria-hidden="true" className="callout-icon" />
      <div className="callout-body">
        {title && <b>{title}</b>}
        {children}
      </div>
    </div>
  );
}

export const Warn = (props: Omit<CalloutProps, 'tone'>) => <Callout tone="warn" {...props} />;
export const Ok = (props: Omit<CalloutProps, 'tone'>) => <Callout tone="ok" {...props} />;
export const Note = (props: Omit<CalloutProps, 'tone'>) => <Callout tone="note" {...props} />;
