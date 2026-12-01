import type { Metadata } from "next";
import Link from "next/link";

import { getRegionCounts } from "@/db/queries";
import { REGIONS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Regions",
  description: "Stories from every state and union territory of India, and from the diaspora.",
};

export default async function RegionsPage() {
  const counts = new Map((await getRegionCounts()).map((r) => [r.region, r.n]));

  const groups = [
    { title: "States", items: REGIONS.slice(0, 28) },
    { title: "Union territories", items: REGIONS.slice(28, 36) },
    { title: "Beyond India", items: REGIONS.slice(36) },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">Regions</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl text-lg">
        Every state and union territory has stories worth keeping. Where there are none yet, yours
        could be the first.
      </p>
      {groups.map((group) => (
        <section key={group.title} aria-labelledby={`g-${group.title}`} className="mt-12">
          <h2 id={`g-${group.title}`} className="font-display text-2xl font-semibold">
            {group.title}
          </h2>
          <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((r) => {
              const n = counts.get(r.value) ?? 0;
              return (
                <li key={r.value} className="border-b">
                  <Link
                    href={n > 0 ? `/explore?region=${r.value}` : `/contribute`}
                    className="group flex items-baseline justify-between gap-4 py-3"
                  >
                    <span className="group-hover:text-primary font-medium">{r.label}</span>
                    <span className="text-muted-foreground text-sm">
                      {n > 0 ? `${n} ${n === 1 ? "story" : "stories"}` : "Add the first"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
