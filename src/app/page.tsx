// OWNER: Matteo — B2B website for airports (landing page).
import Link from "next/link";
export default function Home() {
  return (
    <main className="p-8 space-y-4">
      <h1 className="text-4xl font-bold">Aside</h1>
      <p>The airport that speaks only to you. (Website: TODO Matteo)</p>
      <div className="flex gap-4 underline">
        <Link href="/terminal">Terminal</Link>
        <Link href="/passenger?p=markus">Passenger: Markus</Link>
        <Link href="/passenger?p=max">Passenger: Max</Link>
      </div>
    </main>
  );
}
