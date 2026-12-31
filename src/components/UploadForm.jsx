import { useState } from "react";

export default function UploadForm({ onUpload, errors }) {
  const [text, setText] = useState("");

  async function handleFile(event) {
    const file = event.target.files[0];
    if (file) setText(await file.text());
  }

  function handleSubmit(event) {
    event.preventDefault(); // stop the page from reloading
    if (onUpload(text)) {
      setText("");
      event.target.reset(); // clears the chosen file name
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block font-semibold" htmlFor="file">Choose a JSON file</label>
      <input
        id="file"
        type="file"
        accept=".json,application/json"
        onChange={handleFile}
        className="w-full rounded border-2 border-dashed border-rule bg-paper p-3 text-sm"
      />

      <label className="block font-semibold" htmlFor="json">Or paste JSON</label>
      <textarea
        id="json"
        rows={8}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="w-full rounded border border-rule bg-white p-2 font-mono text-sm"
      />

      <button
        type="submit"
        disabled={!text.trim()}
        className="w-full rounded bg-ledger px-4 py-2 font-semibold text-white disabled:opacity-40"
      >
        Generate dashboard
      </button>

      {errors.length > 0 && (
        <div role="alert" className="text-alert">
          <p className="font-semibold">This file could not be loaded:</p>
          <ul className="list-disc pl-5">
            {errors.slice(0, 8).map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
          {errors.length > 8 && <p>And {errors.length - 8} more.</p>}
        </div>
      )}
    </form>
  );
}