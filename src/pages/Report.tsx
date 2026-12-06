import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  PlusCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BigButton, Card, EmptyState } from '../components';
import { db, type DoseLog, type Medicine } from '../db';
import { useDocumentTitle } from '../hooks';
import {
  buildWeeklyReport,
  getLocalDayBoundsIso,
  toLocalDateKey,
} from '../lib';

export function Report() {
  useDocumentTitle('Weekly Report');
  const navigate = useNavigate();
  const [queryError, setQueryError] = useState<string | null>(null);
  const [now] = useState(() => new Date());
  const todayKey = toLocalDateKey(now);

  const data = useLiveQuery(async () => {
    try {
      setQueryError(null);
      const sevenDaysAgo = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 6,
      );
      const { startIso } = getLocalDayBoundsIso(sevenDaysAgo);
      const { endIso } = getLocalDayBoundsIso(now);

      const [medicines, logs] = await Promise.all([
        db.medicines.toArray(),
        db.doseLogs
          .where('scheduledAt')
          .between(startIso, endIso, true, true)
          .toArray(),
      ]);
      return { medicines, logs };
    } catch {
      setQueryError('Could not load your weekly report from this device.');
      return { medicines: [] as Medicine[], logs: [] as DoseLog[] };
    }
  }, [todayKey]);

  const report = useMemo(() => {
    if (!data) return null;
    return buildWeeklyReport(data.medicines, data.logs, now);
  }, [data, now]);

  const chartSummary = report
    ? `Bar chart showing ${report.totalTaken} taken and ${report.totalMissed} missed doses over the last 7 days.`
    : '';

  return (
    <section aria-labelledby="report-heading" className="flex flex-col gap-5">
      <h1
        id="report-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Weekly Report
      </h1>

      {queryError ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900 font-semibold"
        >
          <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{queryError}</span>
        </div>
      ) : null}

      {!data || !report ? (
        <Card role="status" aria-live="polite">
          <p className="text-lg font-semibold text-slate-700">
            Loading weekly report...
          </p>
        </Card>
      ) : data.medicines.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-8 h-8" />}
          title="No medicines added yet"
          description="Once you add medicines and track your doses, your 7-day summary will appear here."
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
        <>
          {/* Big summary card */}
          <Card highlighted className="flex flex-col gap-2">
            <span className="text-sm font-extrabold uppercase tracking-wide text-teal-900">
              Last 7 days
            </span>
            <p className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              {report.adherencePercent !== null
                ? `${report.adherencePercent}%`
                : 'No data yet'}
            </p>
            <p className="text-lg font-semibold text-slate-800">
              {report.countedDoses > 0
                ? `You took ${report.totalTaken} of ${report.countedDoses} doses this week.`
                : 'No completed or missed doses recorded in the last 7 days yet.'}
            </p>
            {report.totalSkipped > 0 ? (
              <p className="text-base text-slate-700">
                {report.totalSkipped}{' '}
                {report.totalSkipped === 1 ? 'dose' : 'doses'} skipped (not
                counted against adherence).
              </p>
            ) : null}
          </Card>

          {/* Bar chart card */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              Taken vs. Missed by Day
            </h2>

            {/* Accessible legend with icons + patterns */}
            <div
              className="flex flex-wrap items-center gap-4 text-base font-semibold text-slate-900"
              aria-label="Chart legend"
            >
              <div className="inline-flex items-center gap-2">
                <span
                  className="inline-block w-5 h-5 rounded bg-teal-700 border border-teal-900"
                  aria-hidden="true"
                />
                <CheckCircle2
                  className="w-5 h-5 text-teal-800"
                  aria-hidden="true"
                />
                <span>Taken ({report.totalTaken})</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <span
                  className="inline-block w-5 h-5 rounded border border-red-900"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(-45deg, #b91c1c, #b91c1c 3px, #fecaca 3px, #fecaca 6px)',
                  }}
                  aria-hidden="true"
                />
                <AlertTriangle
                  className="w-5 h-5 text-red-800"
                  aria-hidden="true"
                />
                <span>Missed ({report.totalMissed})</span>
              </div>
            </div>

            <div
              role="img"
              aria-label={chartSummary}
              aria-describedby="report-chart-summary"
              className="w-full min-w-0 h-64"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.days}
                  margin={{ top: 8, right: 8, left: -8, bottom: 4 }}
                >
                  <defs>
                    <pattern
                      id="missed-stripe-pattern"
                      width="8"
                      height="8"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="8" height="8" fill="#fecaca" />
                      <rect width="4" height="8" fill="#b91c1c" />
                    </pattern>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
                  <XAxis
                    dataKey="dayLabel"
                    tick={{ fill: '#0f172a', fontSize: 14, fontWeight: 600 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    width={32}
                    tick={{ fill: '#0f172a', fontSize: 14, fontWeight: 600 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#64748b',
                      borderRadius: '0.75rem',
                      color: '#0f172a',
                    }}
                  />
                  <Bar
                    dataKey="taken"
                    name="Taken"
                    fill="#0f766e"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="missed"
                    name="Missed"
                    fill="url(#missed-stripe-pattern)"
                    stroke="#991b1b"
                    strokeWidth={1}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p id="report-chart-summary" className="text-sm text-slate-700">
              {chartSummary}
            </p>

            {/* Accessible text alternative table */}
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left border-collapse text-base">
                <caption className="sr-only">
                  Daily breakdown of taken, missed, and skipped doses for the
                  last 7 days
                </caption>
                <thead>
                  <tr className="border-b-2 border-slate-300 text-slate-900">
                    <th scope="col" className="py-2 pr-3 font-bold">
                      Day
                    </th>
                    <th scope="col" className="py-2 px-3 font-bold">
                      Taken
                    </th>
                    <th scope="col" className="py-2 px-3 font-bold">
                      Missed
                    </th>
                    <th scope="col" className="py-2 pl-3 font-bold">
                      Skipped
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.days.map((day) => (
                    <tr
                      key={day.dateKey}
                      className="border-b border-slate-200 text-slate-800"
                    >
                      <th scope="row" className="py-2 pr-3 font-semibold">
                        {day.fullDateLabel}
                      </th>
                      <td className="py-2 px-3">{day.taken}</td>
                      <td className="py-2 px-3">{day.missed}</td>
                      <td className="py-2 pl-3">{day.skipped}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Missed doses list */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-xl font-bold text-slate-900">Missed doses</h2>

            {report.missedDoses.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-300 p-4 text-emerald-950">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-800 shrink-0"
                  aria-hidden="true"
                />
                <p className="text-base font-semibold">
                  No missed doses in the last 7 days. Great job!
                </p>
              </div>
            ) : (
              <ul
                className="flex flex-col gap-3"
                aria-label="Missed doses in the last 7 days"
              >
                {report.missedDoses.map((item) => (
                  <li
                    key={item.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="text-lg font-bold text-slate-900">
                        {item.medicineName}
                      </p>
                      <p className="text-base text-slate-800">{item.dosage}</p>
                    </div>
                    <p className="text-base font-semibold text-red-900">
                      {item.dateLabel} &bull; {item.timeLabel}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </section>
  );
}
