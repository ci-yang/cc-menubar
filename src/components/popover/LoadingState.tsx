import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState() {
  return (
    <>
      {/* Hero skeleton */}
      <div className="flex w-full flex-col items-center gap-2 pt-1.5 pb-0.5">
        <Skeleton className="h-8 w-[120px]" />
        <Skeleton className="h-3.5 w-20" />
      </div>

      {/* Separator */}
      <div className="mx-auto h-px w-full max-w-[400px] bg-border" />

      {/* Table skeleton */}
      <div className="flex w-full flex-col items-center">
        <div className="flex w-full max-w-[400px] flex-col gap-0">
          {/* Header */}
          <div className="flex w-full items-center border-b border-border pb-1">
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="ml-2 h-3 w-[90px]" />
            <Skeleton className="ml-2 h-3 w-[80px]" />
          </div>
          {/* Rows */}
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex w-full items-center py-[5px]">
              <Skeleton className="h-3.5 flex-1" />
              <Skeleton className="ml-2 h-3.5 w-[90px]" />
              <Skeleton className="ml-2 h-3.5 w-[80px]" />
            </div>
          ))}
          {/* Reset */}
          <Skeleton className="mx-auto h-3 w-[100px]" />
        </div>
      </div>

      {/* Separator */}
      <div className="mx-auto h-px w-full max-w-[400px] bg-border" />

      {/* Quota skeleton */}
      <div className="flex w-full flex-col gap-1.5">
        {/* Title skeleton */}
        <Skeleton className="h-3 w-10" />
        {/* Bar rows */}
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex w-full items-center gap-2">
            <Skeleton className="h-3 w-[60px]" />
            <Skeleton className="h-1 flex-1" />
            <Skeleton className="h-3.5 w-9" />
          </div>
        ))}
      </div>

      {/* Separator */}
      <div className="mx-auto h-px w-full max-w-[400px] bg-border" />

      {/* Sparkline row skeleton */}
      <div className="flex w-full items-center gap-4">
        <div className="flex flex-1 flex-col gap-1">
          <Skeleton className="mx-auto h-3 w-[70px]" />
          <Skeleton className="h-9 w-full" />
        </div>
        <div className="flex w-[120px] flex-col items-center gap-1">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-1.5 w-20" />
          <Skeleton className="h-3.5 w-[30px]" />
        </div>
      </div>
    </>
  );
}
