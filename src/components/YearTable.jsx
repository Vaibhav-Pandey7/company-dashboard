import { formatInr } from "../pipeline/buildModel.js";

const money = (value) => (value == null ? "Not reported" : formatInr(value));

export default function YearTable({ years }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">Year by year</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-rule">
              {["Financial year", "Revenue", "Profit", "Shareholders", "Notes"].map((h) => (
                <th key={h} className="py-2 pr-3">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.year} className="border-b border-rule align-top">
                <td className="py-2 pr-3">{y.year}</td>
                <td className="py-2 pr-3">{money(y.revenue)}</td>
                <td className={`py-2 pr-3 ${y.isLoss ? "text-alert" : ""}`}>{money(y.profit)}</td>
                <td className="py-2 pr-3">{y.shareholders ?? "Not reported"}</td>
                <td className="py-2">
                  {[y.recordId ? null : "No accounts", y.isLoss ? "Loss" : null,
                    ...y.flags.filter((f) => f.level === "review").map((f) => f.message)]
                    .filter(Boolean).join(". ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}