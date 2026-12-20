import type { ReactNode } from 'react';

export function Panel({ children }: { children: ReactNode }) {
  return <section className="panel">{children}</section>;
}

export function Metric({ label }: { label: string }) {
  return (
    <Panel>
      <p className="metric-label">{label}</p>
      <strong className="metric-value">—</strong>
    </Panel>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <Panel>
      <h2>{title}</h2>
      <p>{description}</p>
    </Panel>
  );
}
