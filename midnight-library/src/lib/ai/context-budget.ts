export function fitWordBudget(parts: string[], maxWords: number) {
  let remaining = Math.max(0, maxWords);
  return parts.flatMap((part) => {
    if (!part || remaining === 0) return [];
    const trimmed = part.trim();
    if (!trimmed) return [];
    const words = trimmed.split(/\s+/);
    const kept = words.slice(0, remaining);
    remaining -= kept.length;
    return kept.length ? [kept.join(" ")] : [];
  });
}
