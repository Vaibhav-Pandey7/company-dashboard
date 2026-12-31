import { formatInr } from "./buildModel.js";

const list = new Intl.ListFormat("en-IN");

export function buildSummary({ company, overview, years }) {
  const lines = [];
  if (overview.incorporatedOn) {
    lines.push(`${company}'s incorporation was filed on ${overview.incorporatedOn}.`);
  }

  const reported = years.filter((y) => y.revenue !== null);
  if (reported.length) {
    const first = reported[0];
    const last = reported.at(-1);
    lines.push(
      reported.length === 1
        ? `Reported revenue was ${formatInr(first.revenue)} in FY ${first.year}.`
        : `Reported revenue was ${formatInr(first.revenue)} in FY ${first.year} and ${formatInr(last.revenue)} in FY ${last.year}.`
    );
  }

  const losses = years.filter((y) => y.isLoss).map((y) => y.year);
  if (losses.length) lines.push(`Losses were reported for FY ${list.format(losses)}.`);
  if (overview.directors.length) {
    lines.push(`Directors on record: ${list.format(overview.directors)}.`);
  }
  if (overview.toReview || overview.missing) {
    lines.push(`Items to review: ${overview.toReview}. Missing items: ${overview.missing}.`);
  }
  return lines;
}