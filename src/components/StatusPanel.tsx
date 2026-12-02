import type { ReactNode } from 'react';

export type StatusKind = 'empty' | 'loading' | 'error';

type StatusPanelProps = {
  kind: StatusKind;
  title: string;
  message: ReactNode;
};

const statusLabels: Record<StatusKind, string> = {
  empty: 'Nothing to show',
  loading: 'Loading',
  error: 'Could not load',
};

export function StatusPanel({ kind, title, message }: StatusPanelProps) {
  const isError = kind === 'error';

  return (
    <div
      className={`status-panel status-panel--${kind}`}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      aria-busy={kind === 'loading'}
    >
      <span className="status-indicator" aria-hidden="true">
        {kind === 'loading' ? <span className="status-spinner" /> : null}
      </span>
      <div className="status-copy">
        <p className="status-label">{statusLabels[kind]}</p>
        <p className="status-title">
          <strong>{title}</strong>
        </p>
        <p>{message}</p>
      </div>
    </div>
  );
}
