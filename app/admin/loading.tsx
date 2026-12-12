export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-ivory p-5 sm:p-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="h-10 w-56 animate-pulse rounded-full bg-cream" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-[22px] bg-cream" />)}
      </div>
      <div className="mt-6 h-[420px] animate-pulse rounded-[24px] bg-cream" />
    </div>
  );
}
