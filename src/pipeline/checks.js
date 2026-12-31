const REQUIRED = {
  Incorporation: ["directors", "capital_inr"],
  Accounts: ["financial_year", "unit", "revenue", "profit"],
  "Annual return": ["financial_year", "shareholders"],
  "Share allotment": ["shares", "raised_inr"],
  "Loan registered": ["lender", "amount_inr"],
  "Loan repaid": ["lender", "amount_inr"],
  "Director joined": ["name"],
  "Director left": ["name"],
};
const YEARLY = ["Accounts", "Annual return"];

// "  arvind  RAO " and "Arvind Rao" are the same person
export const nameKey = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const byDate = (a, b) => (a.filedDate ?? "").localeCompare(b.filedDate ?? "");
// "2022-23" gives 2022. "2022-99" is invalid and gives null.
export const startYear = (fy) => {
  const match = /^(\d{4})-(\d{2})$/.exec(fy ?? "");
  if (!match) return null;
  const year = Number(match[1]);
  return Number(match[2]) === (year + 1) % 100 ? year : null;
};
const isEmpty = (value) =>
  value == null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);
export const label = (year) => `${year}-${String(year + 1).slice(2)}`;

// Two records with the same key say the same thing
function contentKey(filing) {
  const copy = { ...filing };
  delete copy.id;
  delete copy.filed;
  delete copy.filedDate;
  for (const field of ["revenue", "profit"]) {
    if (copy[`${field}Inr`] != null) delete copy[field];
  }
  if (copy.revenueInr != null) delete copy.unit;
  return JSON.stringify(Object.entries(copy).sort());
}

export function runChecks({ company, filings, flags }, today = new Date()) {
  const found = [...flags];
  const add = (level, code, recordId, message, details) =>
    found.push({ level, code, recordId, message, ...details });

  // 1. Duplicates
  const seen = new Map();
  const ids = new Set();
  for (const filing of [...filings].sort(byDate)) {
    if (ids.has(filing.id)) add("review", "DUPLICATE_ID", filing.id, "ID appears more than once");
    ids.add(filing.id);

    const key = contentKey(filing);
    if (seen.has(key)) {
      add("review", "DUPLICATE", filing.id, `Same content as ${seen.get(key).id}; counted once`);
      continue;
    }
    seen.set(key, filing);
  }
  const unique = [...seen.values()].sort(byDate);

  // 2. Fields
  for (const f of unique) {
    const known = Object.hasOwn(REQUIRED, f.form);
    if (!known) add("review", "UNKNOWN_FORM", f.id, `Unknown form "${f.form}"`);
    for (const field of known ? REQUIRED[f.form] : []) {
      if (isEmpty(f[field])) {
        add("missing", "MISSING_FIELD", f.id, `${field} is missing or unreadable`);
      }
    }
    if (YEARLY.includes(f.form) && f.financial_year && startYear(f.financial_year) === null) {
      add("review", "BAD_YEAR", f.id, `Unreadable year "${f.financial_year}"`);
    }
    if (f.revenueInr < 0) add("review", "NEGATIVE_REVENUE", f.id, "Revenue is negative");
  }

  // 3. Revisions: the latest filing for a year wins
  const latest = new Map();
  const superseded = [];
  for (const f of unique) {
    if (!YEARLY.includes(f.form) || startYear(f.financial_year) === null) continue;
    const key = `${f.form}|${f.financial_year}`;
    const old = latest.get(key);
    if (old) {
      superseded.push(old);
      add("review", "REVISED", f.id, `Replaces ${old.id} for FY ${f.financial_year}`);
    }
    latest.set(key, f);
  }
  const current = unique.filter((f) => !superseded.includes(f));

  // 4. Loans (matched by lender and amount)
  const open = current.filter((f) => f.form === "Loan registered");
  for (const repaid of current.filter((f) => f.form === "Loan repaid")) {
    const same = open.filter((l) => l.lender === repaid.lender && l.amount_inr === repaid.amount_inr);
    const dated = (l) => Boolean(l.filedDate && repaid.filedDate);
    const loan = same.find((l) => dated(l) && byDate(l, repaid) <= 0) ?? same[0];
    if (!loan) {
      add("review", "NO_MATCHING_LOAN", repaid.id, "No registered loan matches this repayment");
      continue;
    }
    if (!dated(loan)) {
      add("review", "LOAN_DATE_UNKNOWN", repaid.id, `Cannot compare dates with loan ${loan.id}`);
    } else if (byDate(loan, repaid) > 0) {
      add("review", "REPAID_BEFORE_REGISTERED", repaid.id,
        `Repayment filed ${repaid.filedDate}, loan ${loan.id} filed ${loan.filedDate}`);
    }
    open.splice(open.indexOf(loan), 1);
  }

  // 5. Directors
  const directors = new Set();
  for (const f of current) {
    if (f.form === "Incorporation") [f.directors].flat().forEach((name) => nameKey(name) && directors.add(nameKey(name)));
    if (f.form === "Director joined" && nameKey(f.name)) {
      if (directors.has(nameKey(f.name))) add("review", "ALREADY_DIRECTOR", f.id, `${f.name} is already a director`);
      directors.add(nameKey(f.name));
    }
    if (f.form === "Director left" && nameKey(f.name) && !directors.delete(nameKey(f.name))) {
      add("review", "NOT_A_DIRECTOR", f.id, `${f.name} was not listed as a director`);
    }
  }

  // 6. Revenue 10x away from BOTH of the two nearest years (by year, not position)
  const series = current
    .filter((f) => f.form === "Accounts" && f.revenueInr > 0 && startYear(f.financial_year) !== null)
    .sort((a, b) => a.financial_year.localeCompare(b.financial_year));
  series.forEach((f, i) => {
    const near = series
      .map((other, j) => ({
        other,
        same: i === j,
        gap: Math.abs(startYear(other.financial_year) - startYear(f.financial_year)),
      }))
      .filter((n) => !n.same)
      .sort((a, b) => a.gap - b.gap)
      .slice(0, 2)
      .map((n) => n.other.revenueInr);
    if (near.length < 2) return;
    const tooLow = near.every((v) => v >= f.revenueInr * 10);
    const tooHigh = near.every((v) => f.revenueInr >= v * 10);
    if (tooLow || tooHigh) {
      add("review", "SUSPECT_UNIT", f.id, "Revenue differs 10x or more from nearby years; check the unit");
    }
  });

  // 7. Missing years. A year is expected only after 31 January following its end.
  let lastDue = today.getFullYear() - 1;
  while (today <= new Date(lastDue + 2, 0, 31, 23, 59)) lastDue -= 1;

  const born = current.find((f) => f.form === "Incorporation" && f.filedDate)?.filedDate;
  const years = current.map((f) => startYear(f.financial_year)).filter((y) => y !== null);
  // Companies Act s.2(41): incorporated on or after 1 January, the first
  // financial year ends on 31 March of the FOLLOWING year. So the first
  // expected FY always starts in the incorporation's calendar year.
  const first = born ? Number(born.slice(0, 4)) : Math.min(...years);

  if (!Number.isFinite(first)) {
    add("missing", "CANNOT_CHECK_YEARS", null, "No usable financial year or incorporation date");
  }

  for (const form of YEARLY) {
    for (let year = first; year <= lastDue; year += 1) {
      if (!latest.has(`${form}|${label(year)}`)) {
        add("missing", "MISSING_YEAR", null, `No ${form} for FY ${label(year)}`, { form, year: label(year) });
      }
    }
  }

  // Years that should be covered, so the dashboard can show gaps at either end
  const expected = Number.isFinite(first) && first <= lastDue ? { first, last: lastDue } : null;

  return { company, filings: current, superseded, flags: found, expected };
}