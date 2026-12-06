import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Calendar,
  Clock,
  Pencil,
  Pill,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BigButton, Card, ConfirmDialog, EmptyState } from '../components';
import { db, type Medicine } from '../db';
import { useDocumentTitle } from '../hooks';
import { formatTimeDisplay } from '../lib';

const DAY_LABELS: Record<number, string> = {
  0: 'Sun',
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
};

const DISPLAY_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function formatDaysSummary(days: number[]): string {
  if (days.length === 7) return 'Every day';
  return DISPLAY_DAY_ORDER.filter((d) => days.includes(d))
    .map((d) => DAY_LABELS[d])
    .join(', ');
}

export function Medicines() {
  useDocumentTitle('My Medicines');
  const navigate = useNavigate();
  const [medicineToDelete, setMedicineToDelete] = useState<Medicine | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);

  const medicines = useLiveQuery(async () => {
    try {
      setQueryError(null);
      return await db.medicines.orderBy('name').toArray();
    } catch {
      setQueryError('Could not load your medicines from this device.');
      return [];
    }
  });

  const handleConfirmDelete = async () => {
    if (!medicineToDelete?.id) return;

    setIsDeleting(true);
    setActionError(null);
    const medId = medicineToDelete.id;

    try {
      await db.transaction('rw', db.medicines, db.doseLogs, async () => {
        await db.doseLogs.where('medicineId').equals(medId).delete();
        await db.medicines.delete(medId);
      });
      setMedicineToDelete(null);
    } catch {
      setActionError('Could not delete this medicine. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section
      aria-labelledby="medicines-heading"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          id="medicines-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900"
        >
          My Medicines
        </h1>
        <BigButton
          size="md"
          icon={<PlusCircle className="w-5 h-5" />}
          onClick={() => navigate('/add')}
        >
          Add Medicine
        </BigButton>
      </div>

      {queryError || actionError ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900 font-semibold"
        >
          <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{queryError ?? actionError}</span>
        </div>
      ) : null}

      {medicines === undefined ? (
        <Card role="status" aria-live="polite">
          <p className="text-lg font-semibold text-slate-700">
            Loading your medicines...
          </p>
        </Card>
      ) : medicines.length === 0 ? (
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
      ) : (
        <ul className="flex flex-col gap-4" aria-label="Saved medicines">
          {medicines.map((medicine) => (
            <li key={medicine.id}>
              <Card className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="text-xl font-bold text-slate-900">
                    {medicine.name}
                  </h2>
                  <p className="text-lg font-semibold text-teal-900">
                    {medicine.dosage}
                  </p>
                </div>

                <div className="flex flex-col gap-2 text-base text-slate-800">
                  <p className="flex items-center gap-2">
                    <Clock
                      className="w-5 h-5 text-slate-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {medicine.times.map(formatTimeDisplay).join(', ')}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar
                      className="w-5 h-5 text-slate-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {formatDaysSummary(medicine.daysOfWeek)}
                      {medicine.endDate
                        ? ` (${medicine.startDate} to ${medicine.endDate})`
                        : ` (from ${medicine.startDate})`}
                    </span>
                  </p>
                  {medicine.notes ? (
                    <p className="text-base text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                      {medicine.notes}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <BigButton
                    variant="secondary"
                    size="md"
                    icon={<Pencil className="w-5 h-5" />}
                    aria-label={`Edit ${medicine.name}`}
                    onClick={() => navigate(`/medicines/${medicine.id}/edit`)}
                  >
                    Edit
                  </BigButton>
                  <BigButton
                    variant="danger"
                    size="md"
                    icon={<Trash2 className="w-5 h-5" />}
                    aria-label={`Delete ${medicine.name}`}
                    onClick={() => setMedicineToDelete(medicine)}
                  >
                    Delete
                  </BigButton>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(medicineToDelete)}
        title={`Delete ${medicineToDelete?.name ?? 'medicine'}?`}
        description={`This will remove ${medicineToDelete?.name ?? 'this medicine'} and its dose history from this device. This cannot be undone.`}
        confirmLabel="Delete Medicine"
        cancelLabel="Keep Medicine"
        confirmVariant="danger"
        isProcessing={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setMedicineToDelete(null)}
      />
    </section>
  );
}
