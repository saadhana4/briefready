"use client";

export function AnalysisSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Analysing project request"
      className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="card-minimal scan-surface mb-6 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="skeleton-bar h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <div className="skeleton-bar h-5 w-48" />
              <div className="skeleton-bar h-3.5 w-32" />
            </div>
          </div>
          <div className="flex gap-6">
            <div className="skeleton-bar h-10 w-20" />
            <div className="skeleton-bar h-10 w-20" />
            <div className="skeleton-bar h-10 w-20" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(300px,0.84fr)_minmax(0,1.26fr)]">
        <div className="card-minimal scan-surface rounded-2xl p-6">
          <div className="skeleton-bar h-4 w-32" />
          <div className="mt-4 space-y-2.5">
            <div className="skeleton-bar h-3.5 w-full" />
            <div className="skeleton-bar h-3.5 w-11/12" />
            <div className="skeleton-bar h-3.5 w-4/5" />
            <div className="skeleton-bar h-3.5 w-full" />
            <div className="skeleton-bar h-3.5 w-3/4" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="skeleton-bar h-10 w-full rounded-xl" />
          <div className="card-minimal scan-surface space-y-3 rounded-2xl p-6">
            <div className="skeleton-bar h-4 w-40" />
            <div className="skeleton-bar h-16 w-full rounded-xl" />
            <div className="skeleton-bar h-16 w-full rounded-xl" />
            <div className="skeleton-bar h-16 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
