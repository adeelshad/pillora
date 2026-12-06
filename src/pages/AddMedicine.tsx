import {
  AlertCircle,
  ArrowLeft,
  Check,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BigButton, Card, FormField } from '../components';
import { db } from '../db';
import { useDocumentTitle } from '../hooks';
import { toLocalDateKey } from '../lib';

const DAYS_OF_WEEK = [
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
  { value: 0, short: 'Sun', full: 'Sunday' },
] as const;

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

interface FormErrors {
  name?: string;
  dosage?: string;
  times?: string;
  daysOfWeek?: string;
  startDate?: string;
  endDate?: string;
}

const INPUT_BASE_CLASS =
  'w-full min-h-12 rounded-xl border-2 border-slate-400 bg-white px-4 py-3 text-lg text-slate-900 placeholder:text-slate-600';

export function AddMedicine() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);
  useDocumentTitle(isEditMode ? 'Edit Medicine' : 'Add Medicine');
  const parsedId = id ? Number(id) : null;
  const isValidEditId =
    parsedId !== null && Number.isInteger(parsedId) && parsedId > 0;

  const [loadedForId, setLoadedForId] = useState<number | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isLoading =
    isEditMode &&
    isValidEditId &&
    loadedForId !== parsedId &&
    !notFound &&
    !loadError;

  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(ALL_DAYS);
  const [startDate, setStartDate] = useState(() => toLocalDateKey(new Date()));
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isEditMode || !isValidEditId || parsedId === null) {
      return;
    }

    let cancelled = false;

    db.medicines
      .get(parsedId)
      .then((medicine) => {
        if (cancelled) return;
        if (!medicine) {
          setNotFound(true);
        } else {
          setName(medicine.name);
          setDosage(medicine.dosage);
          setTimes(medicine.times.length > 0 ? medicine.times : ['08:00']);
          setDaysOfWeek(medicine.daysOfWeek);
          setStartDate(medicine.startDate);
          setEndDate(medicine.endDate ?? '');
          setNotes(medicine.notes ?? '');
          setLoadedForId(parsedId);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError('Could not load this medicine. Please try again.');
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, isValidEditId, parsedId]);

  const allDaysSelected = ALL_DAYS.every((d) => daysOfWeek.includes(d));

  const toggleDay = (dayValue: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue],
    );
    setErrors((prev) => ({ ...prev, daysOfWeek: undefined }));
  };

  const toggleEveryDay = () => {
    setDaysOfWeek(allDaysSelected ? [] : ALL_DAYS);
    setErrors((prev) => ({ ...prev, daysOfWeek: undefined }));
  };

  const updateTime = (index: number, value: string) => {
    setTimes((prev) => prev.map((t, i) => (i === index ? value : t)));
    setErrors((prev) => ({ ...prev, times: undefined }));
  };

  const addTime = () => {
    setTimes((prev) => [...prev, '12:00']);
    setErrors((prev) => ({ ...prev, times: undefined }));
  };

  const removeTime = (index: number) => {
    setTimes((prev) => prev.filter((_, i) => i !== index));
    setErrors((prev) => ({ ...prev, times: undefined }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Please enter the medicine name.';
    }
    if (!dosage.trim()) {
      nextErrors.dosage = 'Please enter the dosage, such as 500mg or 1 tablet.';
    }

    const validTimes = times.filter((t) => /^\d{2}:\d{2}$/.test(t.trim()));
    if (validTimes.length === 0) {
      nextErrors.times = 'Please add at least one time to take this medicine.';
    }

    if (daysOfWeek.length === 0) {
      nextErrors.daysOfWeek = 'Please choose at least one day of the week.';
    }

    if (!startDate) {
      nextErrors.startDate = 'Please choose a start date.';
    }

    if (endDate && startDate && endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than the start date.';
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const cleanTimes = Array.from(
      new Set(
        times.map((t) => t.trim()).filter((t) => /^\d{2}:\d{2}$/.test(t)),
      ),
    ).sort();

    const payload = {
      name: name.trim(),
      dosage: dosage.trim(),
      times: cleanTimes,
      daysOfWeek: [...daysOfWeek].sort((a, b) => a - b),
      startDate,
      endDate: endDate.trim() ? endDate.trim() : undefined,
      notes: notes.trim() ? notes.trim() : undefined,
    };

    setIsSaving(true);
    try {
      if (isEditMode && id) {
        await db.medicines.update(Number(id), payload);
      } else {
        await db.medicines.add(payload);
      }
      navigate('/medicines');
    } catch {
      setSaveError(
        'Could not save this medicine on your device. Please try again.',
      );
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section
        aria-labelledby="add-medicine-heading"
        className="flex flex-col gap-5"
      >
        <h1
          id="add-medicine-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900"
        >
          {isEditMode ? 'Edit Medicine' : 'Add Medicine'}
        </h1>
        <Card role="status" aria-live="polite">
          <p className="text-lg font-semibold text-slate-700">
            Loading medicine details...
          </p>
        </Card>
      </section>
    );
  }

  if ((isEditMode && !isValidEditId) || notFound || loadError) {
    return (
      <section
        aria-labelledby="add-medicine-heading"
        className="flex flex-col gap-5"
      >
        <h1
          id="add-medicine-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900"
        >
          Edit Medicine
        </h1>
        <Card role="alert" className="flex flex-col gap-4">
          <div className="flex items-center gap-3 text-red-800">
            <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <p className="text-lg font-bold">
              {loadError ?? 'This medicine could not be found.'}
            </p>
          </div>
          <BigButton
            variant="secondary"
            size="md"
            icon={<ArrowLeft className="w-5 h-5" />}
            onClick={() => navigate('/medicines')}
          >
            Back to Medicines
          </BigButton>
        </Card>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="add-medicine-heading"
      className="flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h1
          id="add-medicine-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900"
        >
          {isEditMode ? 'Edit Medicine' : 'Add Medicine'}
        </h1>
        <BigButton
          variant="secondary"
          size="md"
          icon={<ArrowLeft className="w-5 h-5" />}
          onClick={() => navigate('/medicines')}
        >
          Cancel
        </BigButton>
      </div>

      {saveError ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900 font-semibold"
        >
          <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{saveError}</span>
        </div>
      ) : null}

      <Card>
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-6"
        >
          <FormField
            id="medicine-name"
            label="Medicine name"
            hint="For example: Metformin or Vitamin D"
            error={errors.name}
            required
          >
            <input
              id="medicine-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? 'medicine-name-error' : 'medicine-name-hint'
              }
              placeholder="Enter medicine name"
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <FormField
            id="medicine-dosage"
            label="Dosage"
            hint="How much to take each time, e.g. 500mg or 1 tablet"
            error={errors.dosage}
            required
          >
            <input
              id="medicine-dosage"
              type="text"
              value={dosage}
              onChange={(e) => {
                setDosage(e.target.value);
                setErrors((prev) => ({ ...prev, dosage: undefined }));
              }}
              aria-invalid={Boolean(errors.dosage)}
              aria-describedby={
                errors.dosage ? 'medicine-dosage-error' : 'medicine-dosage-hint'
              }
              placeholder="e.g. 1 tablet"
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-base font-bold text-slate-900">
              Times to take{' '}
              <span className="text-red-700" aria-hidden="true">
                *
              </span>
            </legend>
            <p className="text-sm text-slate-700">
              Add every time of day you take this medicine.
            </p>

            <div className="flex flex-col gap-3">
              {times.map((timeValue, index) => {
                const inputId = `medicine-time-${index}`;
                return (
                  <div
                    key={inputId}
                    className="flex flex-wrap sm:flex-nowrap items-end gap-3"
                  >
                    <div className="flex-1 min-w-40 flex flex-col gap-1.5">
                      <label
                        htmlFor={inputId}
                        className="text-sm font-semibold text-slate-800"
                      >
                        Time {index + 1}
                      </label>
                      <input
                        id={inputId}
                        type="time"
                        value={timeValue}
                        onChange={(e) => updateTime(index, e.target.value)}
                        className={INPUT_BASE_CLASS}
                      />
                    </div>
                    <BigButton
                      variant="secondary"
                      size="md"
                      icon={<Trash2 className="w-5 h-5" />}
                      aria-label={`Remove time ${index + 1}`}
                      onClick={() => removeTime(index)}
                    >
                      Remove
                    </BigButton>
                  </div>
                );
              })}
            </div>

            {errors.times ? (
              <p
                role="alert"
                className="flex items-center gap-2 text-sm font-semibold text-red-800 bg-red-50 border border-red-300 rounded-lg px-3 py-2"
              >
                <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{errors.times}</span>
              </p>
            ) : null}

            <div>
              <BigButton
                variant="secondary"
                size="md"
                icon={<Plus className="w-5 h-5" />}
                onClick={addTime}
              >
                Add another time
              </BigButton>
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-base font-bold text-slate-900">
              Days of the week{' '}
              <span className="text-red-700" aria-hidden="true">
                *
              </span>
            </legend>
            <div>
              <button
                type="button"
                aria-pressed={allDaysSelected}
                onClick={toggleEveryDay}
                className={`inline-flex items-center gap-2 min-h-12 px-4 py-2 rounded-xl border-2 text-base font-bold cursor-pointer transition-colors ${
                  allDaysSelected
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-900 border-slate-400 hover:bg-slate-100'
                }`}
              >
                {allDaysSelected ? (
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : null}
                <span>Every day</span>
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
              {DAYS_OF_WEEK.map((day) => {
                const selected = daysOfWeek.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    aria-pressed={selected}
                    aria-label={day.full}
                    onClick={() => toggleDay(day.value)}
                    className={`flex items-center justify-center gap-1 min-h-12 min-w-12 px-2 py-2 rounded-xl border-2 text-base font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-white text-slate-900 border-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    {selected ? (
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : null}
                    <span>{day.short}</span>
                  </button>
                );
              })}
            </div>

            {errors.daysOfWeek ? (
              <p
                role="alert"
                className="flex items-center gap-2 text-sm font-semibold text-red-800 bg-red-50 border border-red-300 rounded-lg px-3 py-2"
              >
                <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{errors.daysOfWeek}</span>
              </p>
            ) : null}
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              id="medicine-start-date"
              label="Start date"
              error={errors.startDate}
              required
            >
              <input
                id="medicine-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setErrors((prev) => ({
                    ...prev,
                    startDate: undefined,
                    endDate: undefined,
                  }));
                }}
                aria-invalid={Boolean(errors.startDate)}
                aria-describedby={
                  errors.startDate ? 'medicine-start-date-error' : undefined
                }
                className={INPUT_BASE_CLASS}
              />
            </FormField>

            <FormField
              id="medicine-end-date"
              label="End date (optional)"
              hint="Leave blank if ongoing"
              error={errors.endDate}
            >
              <input
                id="medicine-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setErrors((prev) => ({ ...prev, endDate: undefined }));
                }}
                aria-invalid={Boolean(errors.endDate)}
                aria-describedby={
                  errors.endDate
                    ? 'medicine-end-date-error'
                    : 'medicine-end-date-hint'
                }
                className={INPUT_BASE_CLASS}
              />
            </FormField>
          </div>

          <FormField
            id="medicine-notes"
            label="Notes (optional)"
            hint="For example: Take with food"
          >
            <textarea
              id="medicine-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              aria-describedby="medicine-notes-hint"
              placeholder="Any helpful instructions..."
              className="w-full rounded-xl border-2 border-slate-400 bg-white px-4 py-3 text-lg text-slate-900 placeholder:text-slate-600"
            />
          </FormField>

          <div className="pt-2">
            <BigButton
              type="submit"
              fullWidth
              disabled={isSaving}
              icon={<Save className="w-6 h-6" />}
            >
              {isSaving
                ? 'Saving...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Save Medicine'}
            </BigButton>
          </div>
        </form>
      </Card>
    </section>
  );
}
