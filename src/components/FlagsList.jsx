const GROUPS = [["review", "Needs review"], ["missing", "Missing"], ["auto", "Formatted automatically"]];

export default function FlagsList({ flags }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl">Data issues</h2>
      {GROUPS.map(([level, title]) => {
        const items = flags.filter((f) => f.level === level);
        if (!items.length) return null;
        return (
          <details key={level} open={level === "review"}>
            <summary className="cursor-pointer font-semibold">{title}: {items.length}</summary>
            <ul className="list-disc pl-5">
              {items.map((f, i) => (
                <li key={i}>{f.recordId && `${f.recordId}: `}{f.message}</li>
              ))}
            </ul>
          </details>
        );
      })}
    </section>
  );
}