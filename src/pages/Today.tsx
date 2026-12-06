import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  AlertTriangle,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  CloudSun,
  Moon,
  PlusCircle,
  RotateCcw,
  SkipForward,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BigButton, Card, ConfirmDialog, EmptyState } from '../components';
import { db, type DoseLog, type DoseStatus, type Medicine } from '../db';
import { useDocumentTitle } from '../hooks';
import {
  ensureDoseLogsForDate,
  formatTimeDisplay,
  formatTodayProgressText,
  getLocalDayBoundsIso,
  summarizeTodayDoses,
  toLocalDateKey,
  type EnrichedDose,
  type TimePeriod,
} from '../lib';

const PERIOD_META: Record<TimePeriod, { label: string; icon: typeof Sun }> = {
  morning: { label: 'Morning', icon: Sun },
  afternoon: { label: 'Afternoon', icon: CloudSun },
  evening: { label: 'Evening', icon: Moon },
};

const PERIOD_ORDER: TimePeriod[] = ['morning', 'afternoon', 'evening'];

function StatusBadge({ status }: { status: DoseStatus }) {
  switch (status) {
    case 'taken':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-400 px-3 py-1 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Taken</span>
        </span>
      );
    case 'missed':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 text-red-900 border border-red-400 px-3 py-1 text-sm font-bold">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Missed</span>
        </span>
      );
    case 'skipped':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 text-slate-900 border border-slate-400 px-3 py-1 text-sm font-bold">
          <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Skipped</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-950 border border-amber-400 px-3 py-1 text-sm font-bold">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Pending</span>
        </span>
      );
  }
}

export function Today() {
  useDocumentTitle('Today');
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  const todayKey = toLocalDateKey(now);

  const [actionError, setActionError] = useState<string | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [doubleDoseTarget, setDoubleDoseTarget] = useState<EnrichedDose | null>(
    null,
  );
  const [isUpdating, setIsUpdating] = useState(false);

  // Refresh clock every 30s for 2-hour missed transition and midnight rollover
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const data = useLiveQuery(async () => {
    try {
      setQueryError(null);
      const { startIso, endIso } = getLocalDayBoundsIso(now);
      const [medicines, logs] = await Promise.all([
        db.medicines.toArray(),
        db.doseLogs
          .where('scheduledAt')
          .between(startIso, endIso, true, true)
          .sortBy('scheduledAt'),
      ]);
      return { medicines, logs };
    } catch {
      setQueryError('Could not load today’s schedule from this device.');
      return { medicines: [] as Medicine[], logs: [] as DoseLog[] };
    }
  }, [todayKey]);

  // Ensure today's DoseLog rows exist on load, at midnight rollover, or when medicines change
  const medicineCount = data?.medicines.length ?? 0;
  useEffect(() => {
    ensureDoseLogsForDate(new Date()).catch(() => {
      setActionError('Could not prepare today’s dose schedule.');
    });
  }, [todayKey, medicineCount]);

  const summary = useMemo(() => {
    if (!data) return null;
    const medicinesById = new Map<number, Medicine>();
    for (const med of data.medicines) {
      if (med.id !== undefined) {
        medicinesById.set(med.id, med);
      }
    }
    return summarizeTodayDoses(data.logs, medicinesById, now);
  }, [data, now]);

  const updateDoseStatus = async (
    logId: number | undefined,
    status: DoseStatus,
  ) => {
    if (logId === undefined) return;
    setIsUpdating(true);
    setActionError(null);
    try {
      await db.doseLogs.update(logId, {
        status,
        takenAt: status === 'pending' ? undefined : new Date().toISOString(),
      });
    } catch {
      setActionError('Could not update this dose. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmDoubleDose = async () => {
    if (!doubleDoseTarget?.log.id) return;
    await updateDoseStatus(doubleDoseTarget.log.id, 'taken');
    setDoubleDoseTarget(null);
  };

  const progressPercent =
    summary && summary.totalCount > 0
      ? Math.round((summary.takenCount / summary.totalCount) * 100)
      : 0;

  return (
    <section aria-labelledby="today-heading" className="flex flex-col gap-5">
      <h1
        id="today-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Today&apos;s Medicines
      </h1>

      {queryError || actionError ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900 font-semibold"
        >
          <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{queryError ?? actionError}</span>
        </div>
      ) : null}

      {!data || !summary ? (
        <Card role="status" aria-live="polite">
          <p className="text-lg font-semibold text-slate-700">
            Loading today&apos;s schedule...
          </p>
        </Card>
      ) : data.medicines.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="w-8 h-8" />}
          title="No medicines added yet"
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
      ) : summary.totalCount === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="w-8 h-8" />}
          title="No doses scheduled for today"
          description="None of your saved medicines are scheduled for today."
          action={
            <BigButton
              variant="secondary"
              onClick={() => navigate('/medicines')}
              fullWidth
            >
              View My Medicines
            </BigButton>
          }
        />
      ) : (
        <>
          {/* Friendly summary + progress */}
          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold text-slate-900">
                {formatTodayProgressText(
                  summary.takenCount,
                  summary.totalCount,
                )}
              </p>
              <span className="text-base font-bold text-teal-900">
                {progressPercent}% complete
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={summary.takenCount}
              aria-valuemin={0}
              aria-valuemax={summary.totalCount}
              aria-label={formatTodayProgressText(
                summary.takenCount,
                summary.totalCount,
              )}
              className="w-full h-4 rounded-full bg-slate-200 overflow-hidden border border-slate-300"
            >
              <div
                className="h-full bg-teal-700 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </Card>

          {/* Prominent Next Dose card */}
          {summary.nextPending ? (
            <Card highlighted className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase tracking-wide text-teal-900">
                  Next dose
                </span>
                <StatusBadge status={summary.nextPending.effectiveStatus} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {summary.nextPending.medicine.name}
                </h2>
                <p className="text-lg font-semibold text-teal-900">
                  {summary.nextPending.medicine.dosage} —{' '}
                  {formatTimeDisplay(summary.nextPending.log.scheduledAt)}
                </p>
                {summary.nextPending.medicine.notes ? (
                  <p className="mt-2 text-base text-slate-700">
                    {summary.nextPending.medicine.notes}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <BigButton
                  fullWidth
                  disabled={isUpdating}
                  icon={<Check className="w-6 h-6" />}
                  onClick={() =>
                    updateDoseStatus(summary.nextPending?.log.id, 'taken')
                  }
                >
                  Taken
                </BigButton>
                <BigButton
                  variant="secondary"
                  size="md"
                  disabled={isUpdating}
                  icon={<SkipForward className="w-5 h-5" />}
                  onClick={() =>
                    updateDoseStatus(summary.nextPending?.log.id, 'skipped')
                  }
                >
                  Skip
                </BigButton>
              </div>
            </Card>
          ) : (
            <Card highlighted className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  All done for today
                </h2>
                <p className="text-base text-slate-700">
                  You have no remaining pending doses today.
                </p>
              </div>
            </Card>
          )}

          {/* Morning / Afternoon / Evening groups */}
          {PERIOD_ORDER.map((period) => {
            const items = summary.grouped[period];
            if (items.length === 0) return null;
            const { label, icon: PeriodIcon } = PERIOD_META[period];

            return (
              <section
                key={period}
                aria-labelledby={`period-${period}`}
                className="flex flex-col gap-3 pt-2"
              >
                <h2
                  id={`period-${period}`}
                  className="flex items-center gap-2 text-xl font-bold text-slate-900"
                >
                  <PeriodIcon
                    className="w-6 h-6 text-teal-800 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </h2>

                <ul className="flex flex-col gap-3">
                  {items.map((item) => {
                    const { log, medicine, effectiveStatus } = item;
                    const isActionable =
                      effectiveStatus === 'pending' ||
                      effectiveStatus === 'missed';

                    return (
                      <li key={log.id ?? `${medicine.id}-${log.scheduledAt}`}>
                        <Card className="flex flex-col gap-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="text-xl font-bold text-slate-900">
                                {medicine.name}
                              </h3>
                              <p className="text-base font-semibold text-slate-700">
                                {medicine.dosage} &bull;{' '}
                                {formatTimeDisplay(log.scheduledAt)}
                              </p>
                            </div>
                            <StatusBadge status={effectiveStatus} />
                          </div>

                          {medicine.notes ? (
                            <p className="text-base text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                              {medicine.notes}
                            </p>
                          ) : null}

                          {log.status === 'taken' && log.takenAt ? (
                            <p className="text-sm font-semibold text-emerald-900">
                              Marked taken at {formatTimeDisplay(log.takenAt)}
                            </p>
                          ) : null}

                          {isActionable ? (
                            <div className="flex flex-col sm:flex-row gap-3">
                              <BigButton
                                fullWidth
                                disabled={isUpdating}
                                icon={<Check className="w-6 h-6" />}
                                aria-label={`Mark ${medicine.name} at ${formatTimeDisplay(log.scheduledAt)} as taken`}
                                onClick={() =>
                                  updateDoseStatus(log.id, 'taken')
                                }
                              >
                                Taken
                              </BigButton>
                              <BigButton
                                variant="secondary"
                                size="md"
                                disabled={isUpdating}
                                icon={<SkipForward className="w-5 h-5" />}
                                aria-label={`Skip ${medicine.name} at ${formatTimeDisplay(log.scheduledAt)}`}
                                onClick={() =>
                                  updateDoseStatus(log.id, 'skipped')
                                }
                              >
                                Skip
                              </BigButton>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-3">
                              {effectiveStatus === 'taken' ? (
                                <BigButton
                                  variant="secondary"
                                  size="md"
                                  disabled={isUpdating}
                                  icon={<Check className="w-5 h-5" />}
                                  onClick={() => setDoubleDoseTarget(item)}
                                >
                                  Already taken
                                </BigButton>
                              ) : null}
                              <BigButton
                                variant="ghost"
                                size="md"
                                disabled={isUpdating}
                                icon={<RotateCcw className="w-5 h-5" />}
                                aria-label={`Undo ${medicine.name} status`}
                                onClick={() =>
                                  updateDoseStatus(log.id, 'pending')
                                }
                              >
                                Undo
                              </BigButton>
                            </div>
                          )}
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      )}

      <ConfirmDialog
        open={Boolean(doubleDoseTarget)}
        title="Already marked as taken"
        description={
          doubleDoseTarget
            ? `You already marked ${doubleDoseTarget.medicine.name} (${doubleDoseTarget.medicine.dosage}) as taken${
                doubleDoseTarget.log.takenAt
                  ? ` at ${formatTimeDisplay(doubleDoseTarget.log.takenAt)}`
                  : ''
              }. Taking another dose could be unsafe. Are you sure you want to mark it taken again?`
            : ''
        }
        confirmLabel="Yes, mark taken again"
        cancelLabel="Cancel"
        confirmVariant="danger"
        isProcessing={isUpdating}
        onConfirm={handleConfirmDoubleDose}
        onCancel={() => setDoubleDoseTarget(null)}
      />
    </section>
  );
}
