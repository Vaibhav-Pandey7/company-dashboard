import { describe, it, expect } from "vitest";
import { runChecks } from "./checks.js";
import { buildModel } from "./buildModel.js";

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