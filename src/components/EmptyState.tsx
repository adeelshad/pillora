import type { ReactNode } from 'react';
import { Card } from './Card';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Card className="text-center py-8 px-6">
      <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
        <div
          className="w-16 h-16 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center border border-teal-200"
          aria-hidden="true"
        >
          {icon}
        </div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <p className="text-base text-slate-700">{description}</p>
        {action ? <div className="mt-2 w-full sm:w-auto">{action}</div> : null}
      </div>
    </Card>
  );
}
