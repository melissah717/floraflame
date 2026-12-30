import type { Metadata } from "next";
import { Breakdown } from "@/components/sections/breakdown";
import { LearnMore } from "@/components/learn-more";
import { ArticleJsonLd } from "@/lib/json-ld";
import { getArchiveBatches } from "@/lib/strains";

// The terpene section is built from the strain catalogue. Same hourly
// re-check as /strains, so a new batch shows up here without a deploy.
export const revalidate = 3600

const TITLE = "Cannabinoids & Terpenes Explained"
const DESCRIPTION =
  "THC, CBD, myrcene, limonene and more: Flora & Flame's guide to cannabinoids, terpenes and plant anatomy, and why they matter more than the THC number."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/learn/the-leaf" },
}

export default async function TheLeafPage() {
  const batches = await getArchiveBatches()

  // One entry per strain that lists terpenes, with the strains currently in
  // rotation first. Only what the section needs is sent to the browser.
  const seen = new Set<string>()
  const strains = batches
    .filter((batch) => {
      if (!batch.terpenes?.length || seen.has(batch.slug)) return false
      seen.add(batch.slug)
      return true
    })
    .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent))
    .map((batch) => ({
      slug: batch.slug,
      name: batch.name,
      image: batch.nugImage ?? batch.image,
      terpenes: batch.terpenes ?? [],
    }))

  return (
    <>
      <ArticleJsonLd path="/learn/the-leaf" headline={TITLE} description={DESCRIPTION} />
      <Breakdown strains={strains} />
      <LearnMore current="/learn/the-leaf" />
    </>
  );
}
