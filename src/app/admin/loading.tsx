export default function AdminLoading() {
  return (
    <div className="min-h-[100dvh] bg-[#FAF6F0]">
      <header className="bg-[#1A1210] px-3.5 py-3 sm:px-6 sm:py-3.5">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-white/10 sm:h-10 sm:w-10" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-36 rounded bg-white/15" />
            <div className="h-2.5 w-20 rounded bg-white/10" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className={`h-[86px] rounded-2xl border border-[#E8DFD3] bg-white ${
                index === 0 ? "col-span-2 sm:col-span-1" : ""
              }`}
            />
          ))}
        </div>

        <div className="mb-6 hidden gap-2 border-b border-[#E8DFD3] pb-3 sm:flex">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-11 w-40 rounded-xl bg-white" />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[132px] rounded-2xl border border-[#E8DFD3] bg-white"
            />
          ))}
        </div>
      </main>
    </div>
  );
}