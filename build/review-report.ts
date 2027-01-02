// The monthly dependency review: one collected report of everything the audit
// and override checks found, posted as an issue on the first day of the month.

/** Markdown for the review issue of the month that today (YYYY-MM-DD) falls in. */
export function reviewReport(problems: string[], today: string): { title: string; body: string } {
  const title = `Dependency review ${today.slice(0, 7)}`;
  const intro = `Monthly review of the accepted advisories and overrides (portfolio ADR 0005), run on ${today}.`;
  const list =
    problems.length === 0
      ? 'Nothing to review this month.'
      : [
          'Fix each item, or review it and set a new review date (the first of a month) in `security/`:',
          '',
          ...problems.map((problem) => `- [ ] ${problem}`),
        ].join('\n');
  return { title, body: `${intro}\n\n${list}\n` };
}
