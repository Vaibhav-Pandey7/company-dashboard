import { startYear, label, nameKey } from "./checks.js";

const rupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
});
export const formatInr = (value) => (value == null ? "unknown amount" : rupeeFormat.format(value));

// One entry per event form. Accounts and annual returns are not events.
const EVENT_TITLES = {
  Incorporation: () => "Company incorporated",
  "Share allotment": (f) => `${f.shares ?? "Unknown number of"} shares issued for ${formatInr(f.raised_inr)}`,
  "Loan registered": (f) => `Loan of ${formatInr(f.amount_inr)} from ${f.lender || "unknown lender"}`,
  "Loan repaid": (f) => `Loan of ${formatInr(f.amount_inr)} to ${f.lender || "unknown lender"} repaid`,
  "Director joined": (f) => `${f.name || "Unknown person"} joined as director`,
  "Director left": (f) => `${f.name || "Unknown person"} left the board`,
};

export function buildModel({ company, filings, superseded, flags, expected }) {
  const flagsFor = (id) => flags.filter((flag) => flag.recordId === id);
  const ofForm = (form) => filings.filter((f) => f.form === form);
  const byYear = (form) =>
    new Map(ofForm(form).map((f) => [startYear(f.financial_year), f]));

  const accounts = byYear("Accounts");
  const returns = byYear("Annual return");
  accounts.delete(null);
  returns.delete(null);

  // Every year from first to last, so gaps stay visible
  const known = [...accounts.keys(), ...returns.keys()];
  if (expected) known.push(expected.first, expected.last);
  const first = known.length ? Math.min(...known) : 0;
  const length = known.length ? Math.max(...known) - first + 1 : 0;

  const years = Array.from({ length }, (_, i) => {
    const year = first + i;
    const record = accounts.get(year);
    const old = record && superseded.find(
      (s) => s.form === "Accounts" && s.financial_year === record.financial_year
    );
    return {
      year: label(year),
      revenue: record?.revenueInr ?? null,
      profit: record?.profitInr ?? null,
      isLoss: (record?.profitInr ?? 0) < 0,
      shareholders: returns.get(year)?.shareholders ?? null,
      recordId: record?.id ?? null,
      original: old ? { id: old.id, revenue: old.revenueInr, profit: old.profitInr } : null,
      flags: record ? flagsFor(record.id) : [],
    };
  });

  const events = filings
    .filter((f) => Object.hasOwn(EVENT_TITLES, f.form))
    .map((f) => ({
      id: f.id,
      date: f.filedDate,
      type: f.form,
      title: EVENT_TITLES[f.form](f),
      flags: flagsFor(f.id),
    }));

  // filings are already in date order
  const directors = new Map(); // name key -> name to display
  const join = (name) => {
    const key = nameKey(name);
    if (key && !directors.has(key)) directors.set(key, String(name).trim().replace(/\s+/g, " "));
  };
  for (const f of filings) {
    if (f.form === "Incorporation") [f.directors].flat().forEach(join);
    if (f.form === "Director joined") join(f.name);
    if (f.form === "Director left") directors.delete(nameKey(f.name));
  }

  const overview = {
    incorporatedOn: ofForm("Incorporation").find((f) => f.filedDate)?.filedDate ?? null,
    directors: [...directors.values()],
    latest: years.findLast((y) => y.revenue !== null) ?? null,
    shareholders: years.findLast((y) => y.shareholders !== null)?.shareholders ?? null,
    toReview: flags.filter((f) => f.level === "review").length,
    missing: flags.filter((f) => f.level === "missing").length,
  };

  return { company, overview, years, events, flags };
}