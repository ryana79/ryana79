export default function LoadingAthletes() {
  return (
    <div role="status" className="mx-auto min-h-screen max-w-7xl px-5 pt-28 sm:px-8">
      <span className="sr-only">Loading athletes</span>
      <div aria-hidden className="route-progress" />
      <div aria-hidden className="loading-shapes">
        <div className="mb-6 h-14 w-2/3 max-w-lg rounded-xl bg-slate-400/15" />
        <div className="mb-8 h-14 rounded-xl bg-blue-300/10" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card-surface overflow-hidden">
              <div className="aspect-[4/5] bg-slate-400/10" />
              <div className="m-4 h-4 w-2/3 rounded-full bg-slate-400/20" />
              <div className="m-4 h-3 w-1/2 rounded-full bg-slate-400/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
