export default function Questions({ questions }) {
  if (!questions.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">Questions to ask</h2>
      <ul className="list-disc pl-5">
        {questions.map((q, i) => (
          <li key={i}>{q.text}{q.recordId && ` (${q.recordId})`}</li>
        ))}
      </ul>
    </section>
  );
}