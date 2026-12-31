import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ReferenceLine, Rectangle, ResponsiveContainer } from "recharts";

const toLakhs = (rupees) => (rupees == null ? null : rupees / 100_000);
const suspect = (row) => row.flags.some((f) => f.code === "SUSPECT_UNIT");

export default function FinancialChart({ years }) {
  const rows = years.map((y) => ({
    year: y.year, Revenue: toLakhs(y.revenue), Profit: toLakhs(y.profit), flagged: suspect(y),
  }));
  const bar = (color) => (props) => (
    <Rectangle {...props} fill={props.payload.flagged ? "#c58a00" : props.value < 0 ? "#a4331f" : color} />
  );

  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">Revenue and profit (₹ lakhs)</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={rows}>
          <XAxis dataKey="year" />
          <YAxis />
          <Tooltip />
          <Legend />
          <ReferenceLine y={0} stroke="#1b2a33" />
          <Bar dataKey="Revenue" fill="#1f4e79" shape={bar("#1f4e79")} />
          <Bar dataKey="Profit" fill="#5b8c6a" shape={bar("#5b8c6a")} />
        </BarChart>
      </ResponsiveContainer>
      <p className="text-sm">Red means a loss. Amber means the reported unit needs checking. An empty year has no accounts.</p>
      {years.filter((y) => y.original).map((y) => (
        <p key={y.year} className="text-sm">
          FY {y.year} was revised. Original ({y.original.id}): revenue {toLakhs(y.original.revenue)}, profit {toLakhs(y.original.profit)} lakhs.
        </p>
      ))}
    </section>
  );
}