import type { RunnerResult, TestCaseResult, WrittenHiddenTests } from "@/lib/types";

export function runWrittenChecks(
  answer: string,
  tests: WrittenHiddenTests
): RunnerResult {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const lower = answer.toLowerCase();

  const results: TestCaseResult[] = [
    {
      name: `Minimum depth (${tests.minWords}+ words)`,
      passed: words >= tests.minWords,
      message:
        words >= tests.minWords
          ? `${words} words written`
          : `Currently ${words} words — aim for at least ${tests.minWords} words.`,
    },
  ];

  for (const kw of tests.requiredKeywords) {
    const ok = lower.includes(kw.toLowerCase());
    results.push({
      name: `Covers key concept: "${kw}"`,
      passed: ok,
      message: ok ? "Included" : `Consider addressing "${kw}" in your explanation.`,
    });
  }

  return {
    passed: results.filter((r) => r.passed).length,
    total: results.length,
    results,
    stdout: `Word count: ${words}`,
  };
}
