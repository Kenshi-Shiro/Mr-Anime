export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 sm:px-6">
      <div className="skeleton h-[50vh] w-full rounded-2xl" />
      <div className="skeleton mt-8 h-7 w-48 rounded-lg" />
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton aspect-[2/3] rounded-xl" />)}
      </div>
    </div>
  );
}
