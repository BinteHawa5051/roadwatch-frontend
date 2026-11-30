import { Suspense } from "react";
import { CitizenPortalTabs } from "@/components/citizen/CitizenPortalTabs";
import { Skeleton } from "@/components/ui/skeleton";

function CitizenTabsFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-full max-w-md rounded-lg" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export default function CitizenPortalPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Citizen Reporting &amp; Tracking Portal
        </h1>
        <p className="text-sm text-slate-600">
          Submit road damage reports and track existing ticket progress.
        </p>
      </header>

      <Suspense fallback={<CitizenTabsFallback />}>
        <CitizenPortalTabs />
      </Suspense>
    </div>
  );
}
