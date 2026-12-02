export default function Loading() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-[#f7f8fa]">
      <div className="h-16 border-b border-slate-200 bg-white" />
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-32 rounded bg-slate-200" />
              <div className="mt-6 h-9 w-full rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
