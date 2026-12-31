export default function Timeline({ events }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">Timeline (by filing date)</h2>
      <ol className="border-l-2 border-rule">
        {events.map((event, i) => (
          <li key={`${event.id}-${i}`} className="py-2 pl-4">
            <p className="text-sm">{event.date ?? "Date unknown"} ({event.id})</p>
            <p>{event.title}</p>
            {event.flags.map((flag) => (
              <p key={flag.code} className="text-sm text-alert">{flag.message}</p>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}