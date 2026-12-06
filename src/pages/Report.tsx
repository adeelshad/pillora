import { BarChart3 } from 'lucide-react';
import { EmptyState } from '../components';

export function Report() {
  return (
    <section aria-labelledby="report-heading" className="flex flex-col gap-5">
      <h1
        id="report-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Weekly Report
      </h1>
      <EmptyState
        icon={<BarChart3 className="w-8 h-8" />}
        title="No dose history yet"
        description="Once you start tracking your medicines, your 7-day summary will appear here."
      />
    </section>
  );
}
