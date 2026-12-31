import SummaryCards from "./components/SummaryCards.jsx";
import FinancialChart from "./components/FinancialChart.jsx";
import YearTable from "./components/YearTable.jsx";
import Timeline from "./components/Timeline.jsx";
import FlagsList from "./components/FlagsList.jsx";
import Questions from "./components/Questions.jsx";
import UploadForm from "./components/UploadForm.jsx";
import { useCompanyData } from "./hooks/useCompanyData.js";

export default function App() {
  const { model, errors, warning, isSample, upload, reset } = useCompanyData();

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <header>
        <h1 className="font-display text-3xl">{model.company}</h1>
        {isSample ? (
          <p>Sample data: this company is made up.</p>
        ) : (
          <button onClick={reset} className="text-ledger underline">Reset to sample</button>
        )}
        {warning && <p role="alert" className="text-alert">{warning}</p>}
      </header>

      <SummaryCards overview={model.overview} summary={model.summary} />
      <FinancialChart years={model.years} />
      <YearTable years={model.years} />
      <Timeline events={model.events} />
      <FlagsList flags={model.flags} />
      <Questions questions={model.questions} />

      <h2 className="font-display text-xl">Load another company</h2>
      <p>Your file stays in your browser.</p>
      <UploadForm onUpload={upload} errors={errors} />
    </main>
  );
}