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
    <aside className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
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
