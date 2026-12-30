export function LoadingSkeleton({ className = "h-6 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-[#E1E8E4] ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <LoadingSkeleton className="h-8 w-44" />
          <LoadingSkeleton className="h-4 w-72" />
        </div>
        <div className="flex gap-3">
          <LoadingSkeleton className="h-10 w-32 rounded-full" />
          <LoadingSkeleton className="h-10 w-32 rounded-full" />
        </div>
      </div>

      {/* 4 KPI tile skeletons */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <LoadingSkeleton className="h-[162px] rounded-3xl" />
        <LoadingSkeleton className="h-[162px] rounded-3xl" />
        <LoadingSkeleton className="h-[162px] rounded-3xl" />
        <LoadingSkeleton className="h-[162px] rounded-3xl" />
      </div>

      {/* 3 balanced column skeletons */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <LoadingSkeleton className="h-[480px] rounded-3xl lg:col-span-5" />
        <LoadingSkeleton className="h-[480px] rounded-3xl lg:col-span-4" />
        <div className="space-y-5 lg:col-span-3">
          <LoadingSkeleton className="h-36 rounded-3xl" />
          <LoadingSkeleton className="h-36 rounded-3xl" />
          <LoadingSkeleton className="h-40 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
