import { formatInr } from "../pipeline/buildModel.js";

export default function SummaryCards({ overview, summary }) {
  const { latest, shareholders, directors } = overview;
  const facts = [
    ["Latest revenue", latest ? formatInr(latest.revenue) : "Not reported", latest && `FY ${latest.year}`],
    ["Latest profit", latest ? formatInr(latest.profit) : "Not reported", latest && `FY ${latest.year}`],
    ["Shareholders", shareholders ?? "Not reported", "Latest annual return"],
    ["Directors", directors.join(", ") || "Not reported", "On record"],
  ];
  return (
    <section className="space-y-3">
      {summary.map((line) => <p key={line}>{line}</p>)}
      <dl className="grid gap-4 border-y border-rule py-4 sm:grid-cols-2">
        {facts.map(([label, value, note]) => (
          <div key={label}>
            <dt className="text-sm">{label}</dt>
            <dd className="font-display text-2xl">{value}</dd>
            <dd className="text-sm opacity-70">{note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}