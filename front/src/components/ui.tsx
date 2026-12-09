import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Image } from "../lib/helpers/image";

/** Shared presentational pieces. Styling lives in index.css (design tokens + component classes). */

const AVATAR_SIZES = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-24 w-24",
  "2xl": "h-32 w-32",
} as const;

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}

/** Round user picture. `src` is a server path like "/images/x.jpg" (or empty for the default picture). */
export const Avatar = ({ src, name = "User", size = "md", className = "" }: AvatarProps) => (
  <Image
    src={src || undefined}
    alt={name}
    loading="lazy"
    className={`avatar ${AVATAR_SIZES[size]} ${className}`}
  />
);

interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Buttons / controls shown on the right side */
  actions?: ReactNode;
}

export const PageHeader = ({ title, subtitle, actions }: PageHeaderProps) => (
  <header className="page-header">
    <div className="min-w-0">
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
  </header>
);

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  /** Optional call to action (a button or link) */
  action?: ReactNode;
}

export const EmptyState = ({ icon: Icon, title, description, action }: EmptyStateProps) => (
  <div className="empty-state">
    <div className="empty-icon">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="text-base font-semibold text-ink">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** Centered spinner for a page or section that is loading. */
export const Loader = ({ label = "Loading" }: { label?: string }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted" role="status">
    <span className="spinner" aria-hidden="true" />
    <span>{label}…</span>
  </div>
);

/** "5m", "3h", "2d" or a short date. Accepts unix seconds, milliseconds, ISO strings or Date. */
export const timeAgo = (value: string | number | Date | null | undefined): string => {
  if (value === null || value === undefined || value === "") return "";
  let date: Date;
  if (value instanceof Date) date = value;
  else if (typeof value === "number") date = new Date(value < 1e12 ? value * 1000 : value);
  else if (/^\d+$/.test(value)) date = new Date(Number(value) < 1e12 ? Number(value) * 1000 : Number(value));
  else date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
