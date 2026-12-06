import { CalendarCheck, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BigButton, EmptyState } from '../components';

export function Today() {
  const navigate = useNavigate();

  return (
    <section aria-labelledby="today-heading" className="flex flex-col gap-5">
      <h1
        id="today-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Today&apos;s Medicines
      </h1>
      <EmptyState
        icon={<CalendarCheck className="w-8 h-8" />}
        title="No medicines scheduled yet"
        description="Add your first medicine to see your daily schedule here."
        action={
          <BigButton
            icon={<PlusCircle className="w-6 h-6" />}
            onClick={() => navigate('/add')}
            fullWidth
          >
            Add a Medicine
          </BigButton>
        }
      />
    </section>
  );
}
