import { ArrowLeft, Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BigButton, EmptyState } from '../components';
import { useDocumentTitle } from '../hooks';

export function NotFound() {
  useDocumentTitle('Page not found');
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex flex-col gap-5"
    >
      <h1
        id="not-found-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Page not found
      </h1>
      <EmptyState
        icon={<Compass className="w-8 h-8" />}
        title="We could not find that page"
        description="The link may be old or typed incorrectly. Tap below to return to today's medicines."
        action={
          <BigButton
            fullWidth
            icon={<ArrowLeft className="w-6 h-6" />}
            onClick={() => navigate('/')}
          >
            Back to Today
          </BigButton>
        }
      />
    </section>
  );
}
