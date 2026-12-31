import { parse, isValid, format } from "date-fns";

const UNIT_TO_RUPEES = { rupees: 1, lakhs: 100_000, crores: 10_000_000 };
const DATE_FORMATS = [
  "yyyy-MM-dd", "yyyy/MM/dd",
  "dd/MM/yyyy", "dd-MM-yyyy", "dd.MM.yyyy",
  "d MMM yyyy", "d MMMM yyyy", "MMM d, yyyy", "MMMM d, yyyy",
];
const UNIT_FIELDS = ["revenue", "profit"]; // depend on "unit"
const PLAIN_FIELDS = ["capital_inr", "raised_inr", "amount_inr", "shares", "shareholders"];

const PLAIN = /^-?\d+(\.\d+)?$/;
const WESTERN = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/; // 1,840,000
const INDIAN = /^-?\d{1,2}(,\d{2})*,\d{3}(\.\d+)?$/; // 18,40,000

export function parseDate(input) {
  const text = input.trim();
  for (const pattern of DATE_FORMATS) {
    const date = parse(text, pattern, new Date());
    if (!isValid(date) || date.getFullYear() < 1900 || date.getFullYear() > 2100) continue;

    const value = format(date, "yyyy-MM-dd");
    // 03/04/2019 could be 3 April or 4 March
    const parts = /^(\d{1,2})[/.-](\d{1,2})[/.-]\d{4}$/.exec(text);
    const ambiguous = Boolean(parts) && +parts[1] <= 12 && +parts[2] <= 12 && +parts[1] !== +parts[2];
    return { value, reformatted: value !== input, ambiguous };
  }
  return null;
}

// Returns a number, or null if the input is not a valid number
export function parseAmount(input) {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;//cause some filings have "NaN" as a number, which is not valid
  if (typeof input !== "string") return null;

  let text = input.trim();
  const bracketed = /^\((.+)\)$/.exec(text); // (3.1) means -3.1 in accounts
  if (bracketed) text = `-${bracketed[1].trim()}`;

  if (![PLAIN, WESTERN, INDIAN].some((rule) => rule.test(text))) return null;
  return Number(text.replaceAll(",", ""));
}

function mostCommonUnit(filings) {
  const counts = {};
  for (const { unit } of filings) {
    if (Object.hasOwn(UNIT_TO_RUPEES, unit)) counts[unit] = (counts[unit] ?? 0) + 1;
  }
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
}

export function normalize(data) {
  const flags = [];
  const addFlag = (level, code, recordId, message) =>
    flags.push({ level, code, recordId, message });
  const usualUnit = mostCommonUnit(data.filings);

  const filings = data.filings.map((filing) => {
    const clean = { ...filing };
    const id = filing.id;

    const date = parseDate(filing.filed);
    clean.filedDate = date?.value ?? null;
    if (!date) {
      addFlag("review", "BAD_DATE", id, `Unreadable date "${filing.filed}"`);
    } else if (date.ambiguous) {
      addFlag("review", "AMBIGUOUS_DATE", id, `"${filing.filed}" read as day/month: ${date.value}`);
    } else if (date.reformatted) {
      addFlag("auto", "DATE_FORMAT", id, `Read "${filing.filed}" as ${date.value}`);
    }

    const read = (field) => {
      const raw = filing[field];
      if (raw == null) return null;
      const amount = parseAmount(raw);
      if (amount === null) {
        addFlag("review", "NOT_A_NUMBER", id, `${field} "${raw}" is not a number`);
      } else if (typeof raw === "string") {
        addFlag("auto", "NUMBER_FROM_TEXT", id, `${field} "${raw}" read as ${amount}`);
      }
      return amount;
    };

    for (const field of PLAIN_FIELDS) {
      if (filing[field] != null) clean[field] = read(field);
    }

    if (UNIT_FIELDS.every((field) => filing[field] == null)) return clean;

    const known = Object.hasOwn(UNIT_TO_RUPEES, filing.unit);
    if (!known) {
      addFlag("review", "BAD_UNIT", id, `Unknown or missing unit "${filing.unit ?? ""}"`);
    } else if (filing.unit !== usualUnit) {
      addFlag("auto", "MIXED_UNIT", id, `Reported in ${filing.unit}; most records use ${usualUnit}`);
    }

    for (const field of UNIT_FIELDS) {
      const amount = read(field);
      clean[`${field}Inr`] =
        known && amount !== null ? Math.round(amount * UNIT_TO_RUPEES[filing.unit]) : null;
    }
    return clean;
  });

  return { company: data.company, filings, flags };
}