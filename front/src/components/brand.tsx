import type { ReactNode } from "react";
import { ThemeToggle } from "../lib/theme";

/** Monogram in a thin gold ring plus the serif wordmark. */
export const BrandMark = ({ size = "md" }: { size?: "md" | "lg" }) => (
  <span className="flex items-center gap-3">
    <span
      className={`flex shrink-0 items-center justify-center rounded-full border border-brand-500/70 bg-brand-100 font-display text-brand-700 italic ${
        size === "lg" ? "h-12 w-12 text-3xl" : "h-10 w-10 text-2xl"
      }`}
      aria-hidden="true"
    >
      G
    </span>
    <span className={`font-display leading-none text-ink ${size === "lg" ? "text-4xl" : "text-[1.7rem]"}`}>
      Ginosyan's
    </span>
  </span>
);

/** Square photos, so each one fits both the tall back slots and the wide front slot. */
const COLLAGE = [
  "https://picsum.photos/seed/sn-post-3/720/720",
  "https://picsum.photos/seed/sn-post-9/720/720",
  "https://picsum.photos/seed/sn-post-14/720/720",
];

/**
 * Where each photo starts: back left, back right, front. The `collage-orbit` animation in index.css
 * moves every photo clockwise through these same slots; without motion they simply stay here.
 */
const COLLAGE_SLOTS = [
  { left: "0%", top: "10%", width: "46%", height: "75%", transform: "rotate(-3deg)", zIndex: 1 },
  { left: "54%", top: "0%", width: "46%", height: "75%", transform: "rotate(2deg)", zIndex: 2 },
  { left: "18%", top: "48%", width: "60%", height: "52%", transform: "rotate(1deg)", zIndex: 3 },
];
/** One third of the 13.5s orbit: the delay that starts each photo at its own slot. */
const COLLAGE_STEP_SECONDS = 4.5;

/**
 * Zigzag right edge of the auth panel, top to bottom: [distance from the panel's right edge in px, height in %].
 * Long steps out, short steps back, drifting slightly inward as it goes down.
 */
const ZIGZAG: [number, number][] = [
  [36, 0], [0, 12], [56, 19], [10, 32], [68, 39], [22, 52], [78, 59.5], [34, 72.5], [88, 80], [44, 93], [98, 100],
];
const ZIGZAG_WIDTH = 110;
/** Room right of the panel for the outer hairline, so the line never spills out of its svg box. */
const EDGE_BLEED = 32;
/** Distance between the gold band and the thin line that runs beside it (px). */
const HAIRLINE_GAP = 15;
const zigzagClip = `polygon(0 0, ${ZIGZAG.map(([x, y]) => `calc(100% - ${x}px) ${y}%`).join(", ")}, 0 100%)`;
const zigzagPoints = (shift = 0) => ZIGZAG.map(([x, y]) => `${ZIGZAG_WIDTH - x + shift},${y}`).join(" ");

/**
 * Gold band along the zigzag cut plus a thin line beside it, drawn in from top to bottom.
 * The strokes keep their width however tall the page is.
 */
const ZigzagEdge = () => (
  <svg
    className="auth-edge-draw pointer-events-none absolute inset-y-0 h-full"
    style={{ right: -EDGE_BLEED }}
    width={ZIGZAG_WIDTH + EDGE_BLEED}
    viewBox={`0 0 ${ZIGZAG_WIDTH + EDGE_BLEED} 100`}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="auth-zigzag" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--edge-gold-1)" }} />
        <stop offset="0.45" style={{ stopColor: "var(--edge-gold-2)" }} />
        <stop offset="1" style={{ stopColor: "var(--edge-gold-3)" }} />
      </linearGradient>
    </defs>
    <polyline
      points={zigzagPoints(HAIRLINE_GAP)}
      fill="none"
      stroke="url(#auth-zigzag)"
      strokeOpacity={0.55}
      strokeWidth={1.25}
      strokeLinejoin="miter"
      vectorEffect="non-scaling-stroke"
    />
    <polyline
      points={zigzagPoints()}
      fill="none"
      stroke="url(#auth-zigzag)"
      strokeWidth={8}
      strokeLinejoin="miter"
      strokeLinecap="square"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Link to the other auth page */
  footer: ReactNode;
}

/** Split layout for the login and signup pages: editorial panel on the left, form on the right. */
export const AuthShell = ({ title, subtitle, children, footer }: AuthShellProps) => (
  <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
    <div className="auth-panel-lift relative z-10 hidden lg:flex">
      <aside
        className="auth-panel relative flex w-full flex-col justify-between overflow-hidden p-12 pr-32 xl:p-16 xl:pr-36"
        style={{ clipPath: zigzagClip }}
      >
        <div className="auth-rise relative">
          <BrandMark size="lg" />
        </div>

        <div
          className="auth-rise collage relative mx-auto my-10 aspect-[5/4] w-full max-w-lg"
          style={{ animationDelay: "120ms" }}
          aria-hidden="true"
        >
          {COLLAGE.map((src, index) => (
            <div
              key={src}
              className="collage-card absolute overflow-hidden rounded-2xl border border-ink/10 shadow-pop"
              style={{ ...COLLAGE_SLOTS[index], animationDelay: `${-index * COLLAGE_STEP_SECONDS}s` }}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </div>
          ))}
        </div>

        <div className="auth-rise relative max-w-md" style={{ animationDelay: "240ms" }}>
          <p className="eyebrow">A private circle</p>
          <p className="mt-4 font-display text-5xl leading-[1.05] text-ink xl:text-6xl">
            Share the moments <span className="text-brand-600 italic">worth keeping.</span>
          </p>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">
            Posts, stories and conversations with the people you actually know. Quiet, considered, yours.
          </p>
        </div>
      </aside>
      <ZigzagEdge />
    </div>

    <main className="relative flex items-center justify-center px-5 py-12 sm:px-8">
      <div className="absolute top-5 right-5">
        <ThemeToggle compact />
      </div>
      <div className="auth-rise w-full max-w-sm" style={{ animationDelay: "180ms" }}>
        <div className="mb-10 lg:hidden">
          <BrandMark />
        </div>
        <p className="eyebrow">Members</p>
        <h1 className="mt-3 font-display text-5xl leading-none text-ink">{title}</h1>
        <p className="mt-3 text-sm text-muted">{subtitle}</p>
        <div className="gold-rule mt-7" />
        {children}
        <p className="mt-8 text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  </div>
);
