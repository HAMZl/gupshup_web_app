/** Remaining-characters indicator, announced politely to screen readers near the limit. */
export function CharCount({ length, max, id }: { length: number; max: number; id: string }) {
  const remaining = max - length;
  const over = remaining < 0;
  const near = remaining <= Math.max(20, max * 0.1);
  return (
    <span
      id={id}
      aria-live={near ? "polite" : "off"}
      className={`text-xs tabular-nums ${over ? "font-semibold text-danger" : near ? "text-brand" : "text-muted"}`}
    >
      {over ? `${-remaining} characters over the limit` : `${remaining} characters left`}
    </span>
  );
}
