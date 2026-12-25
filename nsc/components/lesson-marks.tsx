const LEAN = [-3, 2, -1, 4, -2, 1, 3];

/** One pencil mark per lesson, like the marks on the main site's doorframe: tall once it is finished. */
export function LessonMarks({ complete, total, label }: { complete: number; total: number; label: string }) {
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={complete} aria-label={label} className="lesson-marks">
      {Array.from({ length: total }, (_, index) => (
        <i key={index} className={index < complete ? "lesson-marks__done" : undefined} style={{ rotate: `${LEAN[index % LEAN.length]}deg` }} />
      ))}
    </div>
  );
}
