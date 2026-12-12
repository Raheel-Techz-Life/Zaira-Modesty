export default function AccountLoading() {
  return (
    <main className="container-x py-5 sm:py-10" aria-busy="true" aria-label="Loading your account">
      <div className="h-[220px] animate-pulse rounded-[28px] bg-cocoa/80 sm:h-[260px] sm:rounded-[32px]" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-8">
          <div className="h-56 animate-pulse rounded-[24px] bg-cream" />
          <div className="h-72 animate-pulse rounded-[24px] bg-cream" />
        </div>
        <div className="h-[520px] animate-pulse rounded-[24px] bg-cream" />
      </div>
    </main>
  );
}
