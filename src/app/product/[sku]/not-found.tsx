import Link from "next/link";

export default function ProductMissing() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f5f5f5] px-4">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Part not found</h1>
        <p className="mt-2 text-sm text-[#616161]">That part number is not in the catalogue.</p>
        <Link href="/search" className="mt-4 inline-block text-sm font-medium text-[#0f6cbd]">Back to search</Link>
      </div>
    </main>
  );
}
