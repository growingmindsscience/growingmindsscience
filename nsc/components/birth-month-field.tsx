import { birthYearOptions, MONTH_NAMES } from "@/lib/birth-month";

const SELECT =
  "min-h-12 w-full min-w-0 rounded-control border border-field-line bg-ground px-3 py-2 text-base text-ink focus:border-teal focus-visible:outline-teal";

/**
 * Month + year pickers for a child's birth month. Works the same in every
 * browser (unlike `<input type="month">`) and never asks for a day.
 */
export function BirthMonthField({
  idPrefix,
  todayISO,
}: {
  idPrefix: string;
  /** The parent's local date, YYYY-MM-DD (sets the year range). */
  todayISO: string;
}) {
  const hintId = `${idPrefix}-hint`;
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5" aria-describedby={hintId}>
      <legend className="mb-1.5 text-sm font-medium text-ink">Birth month</legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9.5rem,100%),1fr))] gap-3">
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink" htmlFor={`${idPrefix}-m`}>
          Month
          <select
            id={`${idPrefix}-m`}
            name="birth_month_m"
            required
            defaultValue=""
            className={SELECT}
          >
            <option value="" disabled>
              Pick a month
            </option>
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={String(i + 1)}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-ink" htmlFor={`${idPrefix}-y`}>
          Year
          <select
            id={`${idPrefix}-y`}
            name="birth_month_y"
            required
            defaultValue=""
            className={SELECT}
          >
            <option value="" disabled>
              Pick a year
            </option>
            {birthYearOptions(todayISO).map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p id={hintId} className="text-xs text-ink-muted">
        Month and year only. We never ask for the exact day.
      </p>
    </fieldset>
  );
}
