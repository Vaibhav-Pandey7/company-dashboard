import { validateShape } from "./schema.js";
import { normalize } from "./normalize.js";
import { runChecks } from "./checks.js";
import { buildModel } from "./buildModel.js";
import { buildQuestions } from "./questions.js";
import { buildSummary } from "./summary.js";

const fail = (errors) => ({ ok: false, model: null, errors });

// input: JSON text (from the upload form) or an object (the sample)
export function runPipeline(input, today = new Date()) {
  let data = input;
  if (typeof input === "string") {
    try {
      data = JSON.parse(input);
    } catch (error) {
      return fail([`Not valid JSON: ${error.message}`]);
    }
  }

  const shape = validateShape(data);
  if (!shape.ok) return fail(shape.errors);

  const model = buildModel(runChecks(normalize(shape.data), today));
  return {
    ok: true,
    errors: [],
    model: { ...model, questions: buildQuestions(model), summary: buildSummary(model) },
  };
}