import { Card } from '../components';

export function AddMedicine() {
  return (
    <section
      aria-labelledby="add-medicine-heading"
      className="flex flex-col gap-5"
    >
      <h1
        id="add-medicine-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Add Medicine
      </h1>
      <Card>
        <p className="text-base text-slate-700">
          The medicine form will be added in Milestone 3.
        </p>
      </Card>
    </section>
  );
}
