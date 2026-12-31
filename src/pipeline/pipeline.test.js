import { describe, it, expect } from "vitest";
import { runChecks } from "./checks.js";
import { buildModel } from "./buildModel.js";
import { runPipeline } from "./runPipeline.js";

const rec = (id, form, filedDate, extra = {}) => ({ id, form, filed: filedDate, filedDate, ...extra });
const loan = { lender: "Bank", amount_inr: 100 };
const run = (filings) =>
  runChecks({ company: "T", filings, flags: [] }, new Date(2026, 11, 31)).flags;
const codes = (filings) => run(filings).map((f) => f.code);

describe("runChecks", () => {
  it("finds same content despite different ID and date", () => {
    const list = codes([rec("A", "Director left", "2020-01-01", { name: "X" }),
      rec("B", "Director left", "2020-02-01", { name: "X" })]);
    expect(list).toContain("DUPLICATE");
  });
  it("flags a repeated ID even when content is identical", () => {
    const one = rec("A", "Loan registered", "2020-01-01", loan);
    expect(codes([one, { ...one }])).toEqual(expect.arrayContaining(["DUPLICATE", "DUPLICATE_ID"]));
  });
  it("rejects 2022-99 and accepts 1999-00", () => {
    const ret = (fy) => [rec("A", "Annual return", "2023-01-01", { financial_year: fy, shareholders: 2 })];
    expect(codes(ret("2022-99"))).toContain("BAD_YEAR");
    expect(codes(ret("1999-00"))).not.toContain("BAD_YEAR");
  });
  it("flags blank strings and empty arrays", () => {
    const flags = run([rec("A", "Director joined", "2020-01-01", { name: "   " }),
      rec("B", "Incorporation", "2020-01-01", { directors: [], capital_inr: 1 })]);
    expect(flags.filter((f) => f.code === "MISSING_FIELD")).toHaveLength(2);
  });
  it("treats inherited names as unknown forms", () => {
    expect(codes([rec("A", "constructor", "2020-01-01")])).toContain("UNKNOWN_FORM");
  });
  it("does not guess loan order without a date", () => {
    const list = codes([rec("A", "Loan registered", null, loan), rec("B", "Loan repaid", "2020-01-01", loan)]);
    expect(list).toContain("LOAN_DATE_UNKNOWN");
    expect(list).not.toContain("REPAID_BEFORE_REGISTERED");
  });
  it("says when years cannot be checked", () => {
    expect(codes([rec("A", "Director left", null, { name: "X" })])).toContain("CANNOT_CHECK_YEARS");
  });
});

describe("buildModel", () => {
  const build = (filings) =>
    buildModel(runChecks({ company: "T", filings, flags: [] }, new Date(2026, 11, 31)));
  const born = rec("A", "Incorporation", "2022-05-01", { directors: ["Asha Rao"], capital_inr: 1 });

  it("shows expected years even with no accounts", () => {
    expect(build([born]).years.map((y) => y.year)).toEqual(["2022-23", "2023-24", "2024-25"]);
  });
  it("returns no years when there is nothing to go on", () => {
    expect(build([rec("A", "Director joined", null, { name: "X" })]).years).toEqual([]);
  });
  it("skips an undated incorporation record", () => {
    const undated = rec("B", "Incorporation", null, { directors: ["Z"], capital_inr: 2 });
    expect(build([undated, born]).overview.incorporatedOn).toBe("2022-05-01");
  });
  it("matches director names despite case and spacing", () => {
    const model = build([born, rec("B", "Director left", "2023-01-01", { name: "  asha   RAO " })]);
    expect(model.overview.directors).toEqual([]);
    expect(model.flags.map((f) => f.code)).not.toContain("NOT_A_DIRECTOR");
  });
});

describe("runPipeline", () => {
  const data = { company: "T", filings: [{ id: "A", form: "Accounts", filed: "29/10/2019",
    financial_year: "2018-19", unit: "lakhs", revenue: "2.5", profit: -1 }] };

  it("returns a model without changing the input", () => {
    const before = structuredClone(data);
    const { ok, model } = runPipeline(data, new Date(2019, 11, 1));
    expect(ok).toBe(true);
    expect(model.questions.map((q) => q.text)).toContain("What caused the loss in FY 2018-19?");
    expect(model.summary.length).toBeGreaterThan(0);
    expect(data).toEqual(before);
  });
  it("reports bad JSON and a wrong shape", () => {
    expect(runPipeline("{oops").ok).toBe(false);
    expect(runPipeline({}).errors.length).toBeGreaterThan(0);
  });
});

describe("year calculations", () => {
  const check = (filings) =>
    runChecks({ company: "T", filings, flags: [] }, new Date(2026, 11, 31)).flags;

  it("expects no earlier FY for a January to March incorporation", () => {
    const flags = check([rec("A", "Incorporation", "2023-02-15", { directors: ["X"], capital_inr: 1 })]);
    const years = flags.filter((f) => f.code === "MISSING_YEAR").map((f) => f.year);
    expect(years).not.toContain("2022-23");
    expect(years).toContain("2023-24");
  });
  it("compares revenue with the nearest years, not the nearest rows", () => {
    const acc = (id, fy, revenueInr) => rec(id, "Accounts", "2023-01-01",
      { financial_year: fy, unit: "lakhs", revenue: revenueInr, profit: 0, revenueInr });
    const flags = check([acc("A", "2010-11", 60), acc("B", "2020-21", 50),
      acc("C", "2021-22", 1000), acc("D", "2022-23", 1000)]);
    expect(flags.filter((f) => f.code === "SUSPECT_UNIT").map((f) => f.recordId)).toContain("B");
  });
});

describe("broken files", () => {
  const inc = { id: "1", form: "Incorporation", filed: "2020-05-01", directors: [], capital_inr: 1 };
  const acc = { id: "2", form: "Accounts", filed: "2022-10-01", financial_year: "2021-22",
    unit: "lakhs", revenue: 5, profit: 1 };
  const go = (input) => runPipeline(input, new Date(2026, 11, 31));

  it("rejects invalid JSON and empty filings", () => {
    expect(go("{").ok).toBe(false);
    expect(go({ company: "T", filings: [] }).ok).toBe(false);
  });
  it("handles one year of accounts and no directors", () => {
    const { ok, model } = go({ company: "T", filings: [inc, acc] });
    expect(ok).toBe(true);
    expect(model.overview.directors).toEqual([]);
    expect(model.overview.latest.year).toBe("2021-22");
  });
});