export default function Loading() {
  return (
    <div role="status" className="mx-auto min-h-screen max-w-7xl px-5 pt-28 sm:px-8">
      <span className="sr-only">Loading page</span>
      <div aria-hidden className="route-progress" />
      <div aria-hidden className="loading-shapes space-y-5">
        <div className="h-4 w-32 rounded bg-blue-300/20" />
        <div className="h-12 w-2/3 max-w-lg rounded-lg bg-slate-400/15" />
        <div className="h-16 rounded-xl bg-slate-400/10" />
        <div className="space-y-3 pt-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-20 rounded-xl bg-slate-400/10" />)}
        </div>
      </div>
    </div>
  );
}
