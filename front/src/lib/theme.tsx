import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/**
 * Two themes share the same design tokens (see index.css):
 * "dark" = Noir & Champagne (default), "light" = Ivory & Bronze.
 * The choice is stored in localStorage and applied to <html data-theme>.
 * index.html applies it before the first paint to avoid a flash.
 */
export type Theme = "dark" | "light";

const STORAGE_KEY = "theme";
const THEME_COLORS: Record<Theme, string> = { dark: "#0a0a0b", light: "#f6f2ea" };

export const getTheme = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* private mode: the choice just will not be remembered */
  }
  window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
};

/** Current theme plus a function to switch it; stays in sync across components. */
export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(getTheme);

  useEffect(() => {
    const onChange = () => setTheme(getTheme());
    window.addEventListener("themechange", onChange);
    return () => window.removeEventListener("themechange", onChange);
  }, []);

  return { theme, toggle: () => applyTheme(theme === "dark" ? "light" : "dark") };
};

/** Sliding sun / moon switch. `compact` renders a single round icon button. */
export const ThemeToggle = ({ compact = false }: { compact?: boolean }) => {
  const { theme, toggle } = useTheme();
  const isLight = theme === "light";
  const label = isLight ? "Switch to dark theme" : "Switch to light theme";

  if (compact) {
    return (
      <button type="button" onClick={toggle} className="icon-btn border border-line bg-surface" aria-label={label} title={label}>
        {isLight ? <Moon className="h-[18px] w-[18px]" aria-hidden="true" /> : <Sun className="h-[18px] w-[18px]" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={label}
      onClick={toggle}
      className="flex h-10 w-full items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium text-muted transition-colors duration-200 hover:bg-ink/[0.04] hover:text-ink"
    >
      <span className="flex items-center gap-3.5">
        {isLight ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
        {isLight ? "Light theme" : "Dark theme"}
      </span>
      <span className="relative h-5 w-9 rounded-full border border-line-strong bg-raised" aria-hidden="true">
        <span
          className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-brand-600 transition-all duration-300 ${
            isLight ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
};
