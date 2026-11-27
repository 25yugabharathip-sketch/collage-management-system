export default function LoadingSpinner({
  label = 'Loading...',
  fullPage = false,
}: {
  label?: string;
  fullPage?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullPage ? 'min-h-[60vh]' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="h-9 w-9 rounded-full border-2 border-slate-200 border-t-blue-600 animate-spin" />
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

export function EventGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="rounded-2xl border border-slate-200 bg-white overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/3] bg-slate-200" />
          <div className="p-5 space-y-3">
            <div className="h-3 w-36 bg-slate-200 rounded" />
            <div className="h-5 w-3/4 bg-slate-200 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-4 w-2/3 bg-slate-100 rounded" />
            <div className="pt-2 h-9 w-full bg-slate-200 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
