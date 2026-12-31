import { useMemo, useState } from "react";
import sample from "../data/sample.json";
import { runPipeline } from "../pipeline/runPipeline.js";

const STORAGE_KEY = "company-dashboard:json";

// runPipeline reports expected errors. This also catches unexpected crashes.
function safeRun(input) {
  try {
    return runPipeline(input);
  } catch (error) {
    return { ok: false, model: null, errors: [`Could not process this file: ${error.message}`] };
  }
}

function readSaved() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text && safeRun(text).ok ? text : null;
  } catch {
    return null; // storage can be blocked
  }
}

export function useCompanyData() {
  const [saved, setSaved] = useState(readSaved);
  const [errors, setErrors] = useState([]);
  const [warning, setWarning] = useState("");

  const { model } = useMemo(() => safeRun(saved ?? sample), [saved]);

  // Returns true on success. On failure the current dashboard stays.
  function upload(text) {
    const result = safeRun(text);
    setErrors(result.errors);
    setWarning("");
    if (!result.ok) return false;

    setSaved(text);
    try {
      localStorage.setItem(STORAGE_KEY, text);
    } catch {
      setWarning("Could not save. This data will be lost on refresh.");
    }
    return true;
  }

  function reset() {
    setSaved(null);
    setErrors([]);
    setWarning("");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      setWarning("Could not clear saved data.");
    }
  }

  return { model, errors, warning, isSample: saved === null, upload, reset };
}