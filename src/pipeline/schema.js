import { z } from "zod";

// Shape only: no date or unit rules here.
const filingSchema = z.looseObject({
  id: z.string().min(1),
  form: z.string().min(1),
  filed: z.string(),
  financial_year: z.string().nullish(),
});

const companySchema = z.looseObject({
  company: z.string().min(1),
  filings: z.array(filingSchema).min(1),
});

export function validateShape(data) {
  const result = companySchema.safeParse(data);
  if (result.success) return { ok: true, data: result.data, errors: [] };

  const errors = result.error.issues.map(
    (issue) => `${issue.path.join(".") || "file"}: ${issue.message}`
  );
  return { ok: false, data: null, errors };
}