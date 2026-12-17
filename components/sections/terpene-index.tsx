"use client"

import { useRef, useState } from "react"
import { motion, useScroll, useTransform } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Chapter 1 of the Leaf page: cannabinoids and terpenes as a compact index.
 *
 * There is no panel or diagram. Each entry is one line: name, aroma words,
 * a sentence. On desktop the whole terpene list fits in about one screen.
 *
 * Names are off-white. The one row crossing the middle of the screen takes
 * its own color, handed from row to row as you scroll, so the list has a
 * reading line on a phone too. With a mouse, hovering a row lights it and
 * dims the others.
 */

export type IndexEntry = {
  title: string
  body: string
  /** Three or so aroma words, set beside the name. Terpenes only. */
  notes?: string[]
  /** Legacy-space rgb() string, e.g. "rgb(135 54 148)". */
  accent?: string
}

function luminance([r, g, b]: number[]) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

/**
 * The brand's slate and indica purple are too dark to read as type on the
 * near-black page. This lightens a color toward white, a step at a time,
 * until it is bright enough, and leaves the amber alone.
 */
function legible(rgb: string) {
  let channels = (rgb.match(/\d+/g) ?? []).slice(0, 3).map(Number)
  if (channels.length < 3) return rgb
  for (let step = 0; step < 12 && luminance(channels) < 0.26; step++) {
    channels = channels.map((v) => Math.round(v + (255 - v) * 0.1))
  }
  return `rgb(${channels.join(" ")})`
}

const STATEMENT = "max-w-2xl text-lg leading-snug text-neutral-400 sm:text-xl"

// The site's neutral-800 is pure black, the same as the page, so a rule in
// it disappears. neutral-700 is the darkest step that shows.
const RULE = "border-neutral-700/60"

export function TerpeneIndex({
  cannabinoids,
  terpenes,
  fallbackAccent,
  disabled,
}: {
  cannabinoids: IndexEntry[]
  terpenes: IndexEntry[]
  fallbackAccent: string
  /** Reduced motion: no scroll-driven color. Hover still works. */
  disabled: boolean
}) {
  const [hovered, setHovered] = useState<number | null>(null)

  return (
    <div className="mt-10 sm:mt-12">
      <p className={STATEMENT}>
        <span className="text-neutral-50">Cannabinoids set the intensity.</span>{" "}
        THC and CBD shape the weight of the high.
      </p>
      <ul className={cn("mt-6 border-b", RULE)}>
        {cannabinoids.map((entry) => (
          <IndexRow key={entry.title} entry={entry} />
        ))}
      </ul>

      <p className={cn(STATEMENT, "mt-14 sm:mt-20")}>
        <span className="text-neutral-50">Terpenes set the character.</span>{" "}
        Aroma compounds that give each strain its smell and flavor.
      </p>
      <ul
        className={cn("mt-6 border-b", RULE)}
        onPointerLeave={() => setHovered(null)}
      >
        {terpenes.map((entry, index) => (
          <IndexRow
            key={entry.title}
            entry={entry}
            number={index + 1}
            color={legible(entry.accent ?? fallbackAccent)}
            // While the mouse is on the list the hovered row is the lit
            // one, so the scroll-driven color steps aside.
            scrollLit={!disabled}
            scrollLitHidden={hovered !== null}
            isHovered={hovered === index}
            isDimmed={hovered !== null && hovered !== index}
            onHover={() => setHovered(index)}
          />
        ))}
      </ul>
    </div>
  )
}

function IndexRow({
  entry,
  number,
  color,
  scrollLit = false,
  scrollLitHidden = false,
  isHovered = false,
  isDimmed = false,
  onHover,
}: {
  entry: IndexEntry
  number?: number
  /** Omit for a row that never takes a color (the cannabinoids). */
  color?: string
  scrollLit?: boolean
  scrollLitHidden?: boolean
  isHovered?: boolean
  isDimmed?: boolean
  onHover?: () => void
}) {
  const ref = useRef<HTMLLIElement>(null)

  // A row is lit while it straddles a line just below the middle of the
  // screen. It fades in as its top edge crosses a thin band there and out
  // as its bottom edge crosses the same band. The next row's top is this
  // row's bottom, so the color is handed over and only one row is lit.
  const { scrollYProgress: enter } = useScroll({
    target: ref,
    offset: ["start 0.56", "start 0.53"],
  })
  const { scrollYProgress: exit } = useScroll({
    target: ref,
    offset: ["end 0.56", "end 0.53"],
  })
  const lit = useTransform(() => enter.get() * (1 - exit.get()))

  return (
    <li
      ref={ref}
      // Mouse only: a tap also fires pointerenter, and on a phone that
      // would leave one row lit and the rest dimmed until the next tap.
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onHover?.()
      }}
      style={{ opacity: isDimmed ? 0.4 : 1 }}
      className={cn(
        "grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5 border-t py-5 transition-opacity duration-300 lg:grid-cols-12 lg:items-center lg:gap-x-8 lg:py-4",
        RULE
      )}
    >
      <span
        aria-hidden
        className="text-xs tracking-[0.08em] text-neutral-500 tabular-nums lg:col-span-1"
      >
        {number != null && String(number).padStart(2, "0")}
      </span>

      {/* Sized from the viewport so the longest name ("Caryophyllene")
          exactly fits its column: the full width less gutters and the
          number column on a phone, four of twelve columns on desktop. */}
      <h3 className="relative w-fit font-display text-[min(calc(15.5vw-13px),3.25rem)] leading-[0.9] whitespace-nowrap text-neutral-100 uppercase [font-stretch:68%] lg:col-span-4 lg:text-[min(calc(5.17vw-10px),4rem)]">
        {entry.title}
        {color && scrollLit && (
          <span
            aria-hidden
            className={cn(
              "absolute inset-0 transition-opacity duration-300",
              scrollLitHidden && "opacity-0"
            )}
          >
            <motion.span style={{ color, opacity: lit }}>
              {entry.title}
            </motion.span>
          </span>
        )}
        {color && (
          <span
            aria-hidden
            style={{ color, opacity: isHovered ? 1 : 0 }}
            className="absolute inset-0 transition-opacity duration-300"
          >
            {entry.title}
          </span>
        )}
      </h3>

      {entry.notes && (
        <p className="col-start-2 text-xs tracking-[0.14em] text-neutral-200 uppercase lg:col-span-3 lg:col-start-auto">
          {entry.notes.join(" · ")}
        </p>
      )}
      <p
        className={cn(
          "col-start-2 text-sm leading-relaxed text-neutral-400 lg:col-start-auto",
          entry.notes ? "lg:col-span-4" : "max-w-xl lg:col-span-7"
        )}
      >
        {entry.body}
      </p>
    </li>
  )
}
