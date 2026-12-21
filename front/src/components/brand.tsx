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

const COLLAGE = [
  { src: "https://picsum.photos/seed/sn-post-3/520/680", className: "left-0 top-10 w-[46%] -rotate-3" },
  { src: "https://picsum.photos/seed/sn-post-9/520/680", className: "right-0 top-0 w-[46%] rotate-2" },
  { src: "https://picsum.photos/seed/sn-post-14/640/440", className: "left-[18%] bottom-0 w-[60%] rotate-1" },
];

/**
 * Zigzag right edge of the auth panel, top to bottom: [distance from the panel's right edge in px, height in %].
 * Long steps out, short steps back, drifting slightly inward as it goes down.
 */
const ZIGZAG: [number, number][] = [
  [36, 0], [0, 12], [56, 19], [10, 32], [68, 39], [22, 52], [78, 59.5], [34, 72.5], [88, 80], [44, 93], [98, 100],
];
const ZIGZAG_WIDTH = 110;
const zigzagClip = `polygon(0 0, ${ZIGZAG.map(([x, y]) => `calc(100% - ${x}px) ${y}%`).join(", ")}, 0 100%)`;
const zigzagPoints = ZIGZAG.map(([x, y]) => `${ZIGZAG_WIDTH - x},${y}`).join(" ");

/** Gold line drawn along the zigzag cut; the stroke keeps its width however tall the page is. */
const ZigzagEdge = () => (
  <svg
    className="pointer-events-none absolute inset-y-0 right-0 h-full overflow-visible"
    width={ZIGZAG_WIDTH}
    viewBox={`0 0 ${ZIGZAG_WIDTH} 100`}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="auth-zigzag" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--color-brand-400)" }} />
        <stop offset="0.5" style={{ stopColor: "var(--color-brand-500)" }} />
        <stop offset="1" style={{ stopColor: "var(--color-brand-600)" }} />
      </linearGradient>
    </defs>
    <polyline
      points={zigzagPoints}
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
    <div className="relative hidden lg:flex">
      <aside
        className="relative flex w-full flex-col justify-between overflow-hidden bg-surface p-12 pr-32 xl:p-16 xl:pr-36"
        style={{ clipPath: zigzagClip }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(620px 420px at 78% 12%, rgb(var(--glow) / 0.16), transparent 65%), radial-gradient(520px 380px at 8% 92%, rgb(var(--glow) / 0.1), transparent 65%)",
          }}
          aria-hidden="true"
        />

        <div className="relative">
          <BrandMark size="lg" />
        </div>

        <div className="relative mx-auto my-10 aspect-[5/4] w-full max-w-lg" aria-hidden="true">
          {COLLAGE.map((item) => (
            <img
              key={item.src}
              src={item.src}
              alt=""
              className={`absolute rounded-2xl border border-ink/10 object-cover shadow-pop ${item.className}`}
            />
          ))}
        </div>

        <div className="relative max-w-md">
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
      <div className="w-full max-w-sm">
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
