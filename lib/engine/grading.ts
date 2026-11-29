/**
 * Deterministic ticket grading:
 * Pass ratio of hidden tests minus 0.1 per hint used,
 * with a floor of 0.5 when all hidden tests pass.
 */
export function gradeTicket(
  result: { passed: number; total: number },
  hintsUsed: number
): number {
  if (result.total <= 0) {
    return 0;
  }
  const safeHints = Math.max(0, hintsUsed);
  const ratio = Math.max(0, Math.min(1, result.passed / result.total));
  const raw = ratio - 0.1 * safeHints;

  if (result.passed >= result.total) {
    return Math.round(Math.max(0.5, raw) * 100) / 100;
  }

  return Math.round(Math.max(0, Math.min(1, raw)) * 100) / 100;
}
