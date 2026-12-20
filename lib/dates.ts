export function toDateInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Bitişe kalan tam gün (yukarı yuvarlanır). Bittiyse 0. */
export function daysLeft(endsAt: Date, now = new Date()) {
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / 86_400_000));
}

export function remainingLabel(endsAt: Date, now = new Date()) {
  if (endsAt <= now) return "Sona erdi";
  const d = daysLeft(endsAt, now);
  if (d <= 1) {
    const hours = Math.max(1, Math.ceil((endsAt.getTime() - now.getTime()) / 3_600_000));
    return `${hours} saat kaldı`;
  }
  return `${d} gün kaldı`;
}
