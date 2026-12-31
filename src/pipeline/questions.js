const list = new Intl.ListFormat("en-IN");

// One question template per flag code. Codes not listed here create no question.
const TEMPLATES = {
  REVISED: (year) => `Why were the figures for FY ${year} revised?`,
  SUSPECT_UNIT: (year) => `Is the unit reported for FY ${year} correct?`,
  REPAID_BEFORE_REGISTERED: () => "What are the correct dates for this loan and its repayment?",
  NO_MATCHING_LOAN: () => "Which loan does this repayment belong to?",
  NOT_A_DIRECTOR: () => "When did this person become a director?",
  NEGATIVE_REVENUE: (year) => `Why is revenue negative for FY ${year}?`,
};

export function buildQuestions({ years, flags }) {
  const questions = [];
  const yearOf = (id) => years.find((y) => y.recordId === id)?.year;

  for (const { code, recordId } of flags) {
    if (Object.hasOwn(TEMPLATES, code)) {
      questions.push({ text: TEMPLATES[code](yearOf(recordId)), recordId });
    }
  }

  // All missing years of one form become a single question
  // A plain loop, because Object.groupBy is missing in older browsers
  const gaps = {};
  for (const flag of flags.filter((f) => f.code === "MISSING_YEAR")) {
    (gaps[flag.form] ??= []).push(flag);
  }
  for (const [form, items] of Object.entries(gaps)) {
    const missing = list.format(items.map((f) => f.year));
    questions.push({ text: `Why is there no ${form.toLowerCase()} filing for FY ${missing}?`, recordId: null });
  }

  for (const y of years.filter((y) => y.isLoss)) {
    questions.push({ text: `What caused the loss in FY ${y.year}?`, recordId: y.recordId });
  }
  return questions;
}