import { Pill, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BigButton, EmptyState } from '../components';

export function Medicines() {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="medicines-heading"
      className="flex flex-col gap-5"
    >
      <h1
        id="medicines-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        My Medicines
      </h1>
      <EmptyState
        icon={<Pill className="w-8 h-8" />}
        title="Your medicine list is empty"
        description="Medicines you add will appear here so you can review, edit, or remove them anytime."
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
