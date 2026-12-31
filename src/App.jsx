import SummaryCards from "./components/SummaryCards.jsx";
import FinancialChart from "./components/FinancialChart.jsx";
import YearTable from "./components/YearTable.jsx";
import Timeline from "./components/Timeline.jsx";
import FlagsList from "./components/FlagsList.jsx";
import Questions from "./components/Questions.jsx";
import UploadForm from "./components/UploadForm.jsx";
import { useCompanyData } from "./hooks/useCompanyData.js";

const PANEL = "rounded-lg border border-rule bg-white p-4 sm:p-6";

function Welcome() {
  return (
    <div className={`${PANEL} space-y-4 lg:py-16`}>
      <h2 className="font-display text-3xl">
        See a company's history at a glance
      </h2>
      <p>
        Upload your company's JSON file to generate its dashboard. You will get:
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>A short summary and the latest figures</li>
        <li>Revenue and profit year by year</li>
        <li>A timeline of loans, shares and director changes</li>
        <li>Data issues and questions worth asking</li>
      </ul>
    </div>
  );
}

function Dashboard({ model, onClear }) {
  return (
    <div className="space-y-5">
      <div className={`${PANEL} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-3xl">{model.company}</h2>
          <button onClick={onClear} className="text-ledger underline">
            Clear this company
          </button>
        </div>
        <a href="#upload" className="text-ledger underline lg:hidden">
          Upload another company
        </a>
        <SummaryCards overview={model.overview} summary={model.summary} />
      </div>
      <div className={PANEL}>
        <FinancialChart years={model.years} />
      </div>
      <div className={PANEL}>
        <YearTable years={model.years} />
      </div>
      <div className={PANEL}>
        <Timeline events={model.events} />
      </div>
      <div className={PANEL}>
        <FlagsList flags={model.flags} />
      </div>
      {model.questions.length > 0 && (
        <div className={PANEL}>
          <Questions questions={model.questions} />
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { model, errors, warning, upload, reset } = useCompanyData();

  // After a successful upload, return to the top so the dashboard is visible
  function handleUpload(text) {
    const ok = upload(text);
    if (ok) window.scrollTo({ top: 0, behavior: "smooth" });
    return ok;
  }

  return (
    <div className="mx-auto max-w-[100rem] p-4 sm:p-6">
      <header className="mb-5">
        <h1 className="font-display text-2xl">Company history dashboard</h1>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <main className="min-w-0">
          {model ? <Dashboard model={model} onClear={reset} /> : <Welcome />}
        </main>

        <aside
          id="upload"
          className={`${PANEL} space-y-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto`}
        >
          <h2 className="font-display text-xl">
            {model ? "Upload another company" : "Upload your company"}
          </h2>
          <p className="text-sm">Your file stays in your browser.</p>
          {warning && (
            <p role="alert" className="text-alert">
              {warning}
            </p>
          )}
          <UploadForm onUpload={handleUpload} errors={errors} />
        </aside>
      </div>
      <footer className="mt-10 border-t border-rule py-5 text-center text-sm text-gray-500">
        <p>Built with Effort and Tokens</p>

        <div className="mt-2 flex justify-center gap-4">
          <a
            href="https://github.com/Vaibhav-Pandey7"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ledger underline underline-offset-4"
          >
            GitHub
          </a>

          <a
            href="https://vaibhavpandey.is-a.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ledger underline underline-offset-4"
          >
            Portfolio
          </a>
        </div>

        <p className="mt-2 text-xs">Made by Vaibhav · {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
