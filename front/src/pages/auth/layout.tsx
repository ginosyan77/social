import { useEffect, useState } from "react";
import { Outlet, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import { IRequest, IResponse, IUser } from "../../types";
import axios from "axios";
import { Axios } from "../../lib/api";
import { Avatar } from "../../components/ui";
import { BrandMark } from "../../components/brand";
import { ThemeToggle } from "../../lib/theme";
import {
  Activity,
  Bell,
  CircleUserRound,
  Flame,
  GalleryVerticalEnd,
  Home,
  Images,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Settings,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  end?: boolean;
  badge?: number;
  /** Other paths that keep this item highlighted */
  alsoActiveOn?: string[];
}

const Brand = () => (
  <Link to="/profile/feed" aria-label="Ginosyan's, go to feed">
    <BrandMark />
  </Link>
);

const RETRY_DELAY_MS = 3000;

/** Pages fire this event when something changed the sidebar counters (messages read, notifications read). */
export const COUNTERS_EVENT = "sidebar-counters";
export const refreshCounters = () => window.dispatchEvent(new Event(COUNTERS_EVENT));

export const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<IUser | null>(null);
  const [requestCount, setRequestCount] = useState<number>(0);
  const [notificationCount, setNotificationCount] = useState<number>(0);
  const [messageCount, setMessageCount] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;

    const verify = () => {
      Axios.get<IResponse>("/verify")
        .then((res) => {
          if (cancelled) return;
          setServerDown(false);
          setUser(res.data.payload as IUser);
        })
        .catch((err) => {
          if (cancelled) return;
          // Only an explicit "not authenticated" answer from the server ends the session.
          // Network errors, crashes and 5xx responses keep the user signed in and retry.
          if (axios.isAxiosError(err) && err.response?.status === 403) {
            navigate("/login");
            return;
          }
          setServerDown(true);
          retryTimer = window.setTimeout(verify, RETRY_DELAY_MS);
        });
    };

    verify();
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, []);

  // Refresh the sidebar counters when the user moves to another page, when a page asks for it
  // (for example after a conversation was read) and every 30 seconds for new messages
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      Axios.get<IResponse>("/requests")
        .then((res) => setRequestCount((res.data.payload as IRequest[])?.length || 0))
        .catch(() => setRequestCount(0));
      Axios.get<IResponse<number>>("/notifications/unread-count")
        .then((res) => setNotificationCount(res.data.payload || 0))
        .catch(() => setNotificationCount(0));
      Axios.get<IResponse<number>>("/messages/unread-count")
        .then((res) => setMessageCount(Number(res.data.payload) || 0))
        .catch(() => setMessageCount(0));
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener(COUNTERS_EVENT, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(COUNTERS_EVENT, refresh);
    };
  }, [user?.id, location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    Axios.post("/logout")
      .catch(() => undefined)
      .finally(() => navigate("/login"));
  };

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "Discover",
      items: [
        { to: "/profile/feed", icon: Home, label: "Feed" },
        { to: "/profile/trending", icon: Flame, label: "Trending" },
        { to: "/profile/search", icon: Search, label: "Search" },
        { to: "/profile/stories", icon: Images, label: "Stories" },
      ],
    },
    {
      title: "Social",
      items: [
        { to: "/profile/messages", icon: MessageCircle, label: "Messages", badge: messageCount },
        { to: "/profile/notifications", icon: Bell, label: "Notifications", badge: notificationCount },
        { to: "/profile/activity", icon: Activity, label: "Activity" },
        { to: "/profile/requests", icon: UserPlus, label: "Requests", badge: requestCount },
      ],
    },
    {
      title: "You",
      items: [
        {
          to: "/profile",
          icon: CircleUserRound,
          label: "Profile",
          end: true,
          alsoActiveOn: ["/profile/followers", "/profile/followings"],
        },
        { to: "/profile/posts", icon: GalleryVerticalEnd, label: "Posts" },
        { to: "/profile/settings", icon: Settings, label: "Settings" },
      ],
    },
  ];

  const navLinkClass = (isActive: boolean) =>
    `group relative flex h-10 items-center gap-3.5 rounded-xl px-3.5 text-sm font-medium transition-colors duration-200 ${
      isActive
        ? "bg-brand-100 text-brand-700 ring-1 ring-brand-200 before:absolute before:top-2.5 before:bottom-2.5 before:-left-3 before:w-0.5 before:rounded-full before:bg-brand-600"
        : "text-muted hover:bg-ink/[0.04] hover:text-ink"
    }`;

  const navigation = (
    <nav className="scroll-quiet flex-1 space-y-6 overflow-y-auto px-4 pt-3 pb-6" aria-label="Main">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="eyebrow mb-2.5 px-3.5 text-[10px] text-brand-400">{group.title}</p>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  navLinkClass(isActive || !!item.alsoActiveOn?.includes(location.pathname.replace(/\/+$/, "")))
                }
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                {!!item.badge && item.badge > 0 && (
                  <span className="badge ml-auto">{item.badge > 99 ? "99+" : item.badge}</span>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  const accountCard = user && (
    <div className="space-y-2 px-4 pb-4">
      <ThemeToggle />
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-raised p-2.5">
        <Link to="/profile" className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar src={user.picture} name={`${user.name} ${user.surname}`} size="md" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink">
              {user.name} {user.surname}
            </span>
            <span className="block truncate text-xs text-brand-500">View profile</span>
          </span>
        </Link>
        <button type="button" onClick={handleLogout} className="icon-btn" aria-label="Log out" title="Log out">
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  if (!user) {
    return serverDown ? (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-2 bg-canvas px-4 text-center" role="status">
        <p className="text-base font-semibold text-ink">Can't reach the server</p>
        <p className="text-sm text-muted">You are still signed in. Reconnecting…</p>
      </div>
    ) : null;
  }

  return (
    user && (
      <div className="min-h-dvh">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface/80 backdrop-blur-xl lg:flex">
          <div className="flex h-[4.5rem] shrink-0 items-center px-6">
            <Brand />
          </div>
          {navigation}
          {accountCard}
        </aside>

        {/* Mobile top bar */}
        <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-canvas/85 px-4 backdrop-blur-xl lg:hidden">
          <Brand />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="icon-btn"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 top-14 z-30 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-scrim/60"
              aria-label="Close menu"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-pop">
              {navigation}
              {accountCard}
            </div>
          </div>
        )}

        <main className="min-h-dvh pt-14 lg:pt-0 lg:pl-64">
          <Outlet context={{ user, setUser }} />
        </main>
      </div>
    )
  );
};
