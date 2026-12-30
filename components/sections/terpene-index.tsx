"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useLenis } from "@/components/smooth-scroll"

/**
 * Chapter 1 of the Leaf page: cannabinoids and terpenes, explained with
 * the farm's own flower.
 *
 * It is set like the Soil page: a photo, a heading, plain paragraphs. Each
 * terpene has its description and, beside it, the close-ups of every
 * strain in the catalogue that lists it, strongest first. Picking a strain
 * shows its photo large and marks it in every terpene row it appears in,
 * so the list doubles as "what is in this jar". From 1024px up the large
 * photo is pinned beside the list; below that there is no room for it, so
 * tapping a strain opens it in a dialog instead.
 *
 * Terpenes come from the strain catalogue (drop_batches.terpenes). If the
 * catalogue is empty or unreachable the page still reads: the descriptions
 * are all shown, just without photos.
 */

export type IndexEntry = {
  title: string
  body: string
}

export type LeafStrain = {
  slug: string
  name: string
  /** Nug close-up. */
  image: string
  /** Dominant terpenes, strongest first. */
  terpenes: string[]
}

// The site's neutral-800 is pure black, the same as the page, so a rule in
// it disappears. neutral-700 is the darkest step that shows.
const RULE = "border-neutral-700/60"

const LEAD = "text-xl leading-snug text-neutral-50 sm:text-2xl"

/** Where a terpene sits in a strain's list (0 = strongest), or -1. */
function rankOf(strain: LeafStrain, terpene: string) {
  const needle = terpene.toLowerCase()
  return strain.terpenes.findIndex((t) => t.toLowerCase().includes(needle))
}

/** "Myrcene, limonene and pinene" */
function sentenceList(items: string[]) {
  const words = items.map((item, i) =>
    i === 0 ? item : item.charAt(0).toLowerCase() + item.slice(1)
  )
  if (words.length < 3) return words.join(" and ")
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`
}

export function TerpeneIndex({
  cannabinoids,
  terpenes,
  strains,
}: {
  cannabinoids: IndexEntry[]
  terpenes: IndexEntry[]
  /** Strains that list terpenes, the ones to feature first. May be empty. */
  strains: LeafStrain[]
}) {
  // Hovering previews a strain; clicking or tapping keeps it.
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)

  // The preview ends a beat after the pointer leaves a photo. Crossing the
  // gap to the next photo, or to the next row, cancels it, so the list goes
  // straight from one strain to the other without flashing back in between.
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelEnd = () => {
    if (endTimer.current) clearTimeout(endTimer.current)
    endTimer.current = null
  }
  const preview = (slug: string) => {
    cancelEnd()
    setHovered(slug)
  }
  const endPreview = () => {
    cancelEnd()
    endTimer.current = setTimeout(() => setHovered(null), 140)
  }
  useEffect(
    () => () => {
      if (endTimer.current) clearTimeout(endTimer.current)
    },
    []
  )

  // Below 1024px the large photo opens in a dialog. The dialog element is
  // always in the page; sheetSlug is the strain it last showed, kept after
  // closing so the photo is still there while the dialog fades out.
  const lenis = useLenis()
  const sheetRef = useRef<HTMLDialogElement>(null)
  const [sheetSlug, setSheetSlug] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const sheet = strains.find((s) => s.slug === sheetSlug) ?? null
  const openSheet = (slug: string) => {
    setSheetSlug(slug)
    setPinned(slug)
    setSheetOpen(true)
    sheetRef.current?.showModal()
  }
  // The page behind holds still while the dialog is up.
  useEffect(() => {
    if (!sheetOpen) return
    document.body.style.overflow = "hidden"
    lenis?.stop()
    return () => {
      document.body.style.overflow = ""
      lenis?.start()
    }
  }, [sheetOpen, lenis])

  const pickedSlug = hovered ?? pinned
  const picked = strains.find((s) => s.slug === pickedSlug) ?? null
  const shown = picked ?? strains[0] ?? null

  const rows = terpenes.map((entry, order) => ({
    entry,
    order,
    carriers: strains
      .map((strain) => ({ strain, rank: rankOf(strain, entry.title) }))
      .filter((c) => c.rank >= 0)
      .sort((a, b) => a.rank - b.rank),
  }))
  const hasCatalogue = strains.length > 0
  // Most widely carried first. Without a catalogue, the written order.
  const listed = hasCatalogue
    ? rows
        .filter((r) => r.carriers.length > 0)
        .sort((a, b) => b.carriers.length - a.carriers.length || a.order - b.order)
    : rows
  const unlisted = hasCatalogue ? rows.filter((r) => r.carriers.length === 0) : []

  return (
    <div className="mt-12 sm:mt-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <p className={cn(LEAD, "lg:col-span-4")}>
          Cannabinoids set the intensity. THC and CBD shape the weight of the
          high.
        </p>
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-12 lg:col-span-8">
          {cannabinoids.map((entry) => (
            <div key={entry.title}>
              <h3 className="font-display text-2xl sm:text-3xl">
                {entry.title}
              </h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-neutral-300">
                {entry.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-20 grid gap-10 sm:mt-28 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <p className={LEAD}>
            Terpenes set the character. They are the aroma compounds that give
            each strain its smell and flavor.
          </p>
          {hasCatalogue && (
            <p className="mt-4 text-base leading-relaxed text-neutral-400">
              These are the ones in our flower, most common first. Pick a
              strain to see what it carries, or{" "}
              <Link
                href="/strains"
                className="text-neutral-200 underline underline-offset-4 hover:text-neutral-50"
              >
                see every strain
              </Link>
              .
            </p>
          )}

          {shown && (
            <figure className="sticky top-28 mt-10 hidden lg:block">
              {/* Never wider than its column, and never taller than a short laptop
                  screen; the 2:3 ratio is the nug shots' own. */}
              <div className="relative aspect-[2/3] w-full max-w-[min(24rem,calc((100svh_-_17rem)_*_2_/_3))] overflow-hidden rounded-2xl">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={shown.slug}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={shown.image}
                      alt={`${shown.name} cannabis flower, close up`}
                      fill
                      sizes="(min-width: 1024px) 28vw, 1px"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
              <figcaption className="mt-4 max-w-xs">
                <p className="truncate font-display text-xl">{shown.name}</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                  {sentenceList(shown.terpenes)}, strongest first.
                </p>
              </figcaption>
            </figure>
          )}
        </div>

        <div className="lg:col-span-8">
          <ul className={cn("border-b", RULE)}>
            {listed.map(({ entry, carriers }) => {
              return (
                <li
                  key={entry.title}
                  className={cn(
                    "grid gap-x-10 gap-y-3.5 border-t py-6 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] sm:py-7",
                    RULE
                  )}
                >
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl">
                      {entry.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-neutral-300 sm:mt-3 sm:text-base">
                      {entry.body}
                    </p>
                  </div>

                  {carriers.length > 0 && (
                    <div>
                      <ul className="flex flex-wrap gap-1.5">
                        {carriers.map(({ strain }) => {
                          const isPicked = picked?.slug === strain.slug
                          return (
                            <li key={strain.slug}>
                              <button
                                type="button"
                                title={strain.name}
                                aria-label={strain.name}
                                aria-pressed={pinned === strain.slug}
                                onPointerEnter={(e) => {
                                  if (e.pointerType === "mouse")
                                    preview(strain.slug)
                                }}
                                onPointerLeave={(e) => {
                                  if (e.pointerType === "mouse") endPreview()
                                }}
                                onFocus={(e) => {
                                  // Keyboard focus only. A tap or click also
                                  // focuses the button, and would leave the
                                  // strain picked after its dialog closes.
                                  if (e.currentTarget.matches(":focus-visible"))
                                    preview(strain.slug)
                                }}
                                onBlur={endPreview}
                                onClick={() => {
                                  if (
                                    window.matchMedia("(min-width: 1024px)")
                                      .matches
                                  ) {
                                    setPinned((prev) =>
                                      prev === strain.slug ? null : strain.slug
                                    )
                                  } else {
                                    openSheet(strain.slug)
                                  }
                                }}
                                className={cn(
                                  "relative block h-[3.375rem] w-9 cursor-pointer sm:h-[4.125rem] sm:w-11 overflow-hidden rounded-md transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-50",
                                  isPicked && "outline-2 outline-offset-2 outline-neutral-50",
                                  picked && !isPicked && "opacity-35"
                                )}
                              >
                                <Image
                                  src={strain.image}
                                  alt=""
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

          {unlisted.length > 0 && (
            <div className="pt-7">
              <p className="text-base text-neutral-400">
                Less common, and not in our strains right now.
              </p>
              <div className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
                {unlisted.map(({ entry }) => (
                  <div key={entry.title}>
                    <h3 className="font-display text-xl">{entry.title}</h3>
                    <p className="mt-2 max-w-md text-base leading-relaxed text-neutral-300">
                      {entry.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {hasCatalogue && (
        <dialog
          ref={sheetRef}
          data-lenis-prevent
          aria-labelledby="leaf-strain-name"
          onClose={() => {
            setSheetOpen(false)
            setPinned(null)
          }}
          onClick={(e) => {
            // The dialog's own box is filled edge to edge by its content, so
            // a click that lands on the dialog itself is on the backdrop.
            if (e.target === e.currentTarget) e.currentTarget.close()
          }}
          className={cn(
            "m-auto w-[min(22rem,calc(100vw-2.5rem))] max-h-[calc(100svh-2.5rem)] overflow-y-auto rounded-2xl border bg-neutral-900 p-0 text-neutral-50 backdrop:bg-black/75 backdrop:backdrop-blur-sm",
            RULE,
            "translate-y-3 opacity-0 transition-[opacity,translate,overlay,display] transition-discrete duration-200 ease-out open:translate-y-0 open:opacity-100 starting:open:translate-y-3 starting:open:opacity-0 motion-reduce:transition-none"
          )}
        >
          {sheet && (
            <div className="relative p-5">
              <button
                type="button"
                aria-label="Close"
                onClick={() => sheetRef.current?.close()}
                className="absolute right-3 top-3 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-neutral-700 bg-neutral-900/70 text-neutral-200 transition-colors active:border-neutral-500 active:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-50"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M3 3l10 10M13 3L3 13" />
                </svg>
              </button>
              {/* Sized so the photo and its caption fit a short phone
                  without scrolling. */}
              <div className="relative mx-auto aspect-[2/3] w-full max-w-[calc((100svh_-_13rem)_*_2_/_3)]">
                <Image
                  key={sheet.slug}
                  src={sheet.image}
                  alt={`${sheet.name} cannabis flower, close up`}
                  fill
                  sizes="(min-width: 1024px) 1px, 320px"
                  className="object-cover"
                />
              </div>
              <h3 id="leaf-strain-name" className="mt-4 font-display text-2xl">
                {sheet.name}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-neutral-400">
                {sentenceList(sheet.terpenes)}, strongest first.
              </p>
            </div>
          )}
        </dialog>
      )}
    </div>
  )
}
