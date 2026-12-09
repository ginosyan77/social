import { useState } from "react";
import { Link, NavLink, Outlet, useMatch, useNavigate, useOutletContext } from "react-router-dom";
import { ChevronRight, ImageUp, KeyRound, LogOut, ShieldCheck, type LucideIcon } from "lucide-react";
import { Axios } from "../../../lib/api";
import { IContext } from "../../../types";
import { Avatar, PageHeader } from "../../../components/ui";

interface Section {
  to: string;
  icon: LucideIcon;
  label: string;
  description: string;
}

const SECTIONS: Section[] = [
  {
    to: "changePassword",
    icon: KeyRound,
    label: "Password & login",
    description: "Change the password and login you sign in with.",
  },
  {
    to: "image-pickker",
    icon: ImageUp,
    label: "Profile pictures",
    description: "Update your profile picture and cover photo.",
  },
  {
    to: "accountPrivacy",
    icon: ShieldCheck,
    label: "Privacy & blocking",
    description: "Make your account private, choose read receipts and manage blocked people.",
  },
];

export const Settings = () => {
  const context = useOutletContext<IContext>();
  const navigate = useNavigate();
  const isOverview = !!useMatch("/profile/settings");
  const [loggingOut, setLoggingOut] = useState(false);
  const { user } = context;

  const handleLogout = () => {
    setLoggingOut(true);
    Axios.post("/logout")
      .catch(() => undefined)
      .finally(() => navigate("/login"));
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
      isActive ? "bg-brand-50 text-brand-700" : "text-body hover:bg-subtle hover:text-ink"
    }`;

  return (
    <div className="page-wide">
      <PageHeader title="Settings" subtitle="Manage your account, pictures and privacy." />

      <div className="grid items-start gap-4 md:grid-cols-[240px_minmax(0,1fr)] md:gap-6">
        <div className="card p-2">
          <nav className="space-y-0.5" aria-label="Settings">
            {SECTIONS.map((section) => (
              <NavLink key={section.to} to={section.to} className={navLinkClass}>
                <section.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{section.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="divider my-2" />
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-danger transition-colors duration-150 hover:bg-danger-soft disabled:opacity-50"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </div>

        <div className="card card-pad min-w-0">
          {isOverview ? (
            <div>
              <div className="flex items-center gap-4">
                <Avatar src={user.picture} name={`${user.name} ${user.surname}`} size="lg" />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-ink">
                    {user.name} {user.surname}
                  </h2>
                  {user.login && <p className="truncate text-sm text-muted">@{user.login}</p>}
                </div>
                <Link to="/profile" className="btn btn-secondary btn-sm ml-auto">
                  View profile
                </Link>
              </div>

              <div className="divider my-5" />

              <ul className="-mx-2 space-y-1">
                {SECTIONS.map((section) => (
                  <li key={section.to}>
                    <Link
                      to={section.to}
                      className="flex items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-subtle"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <section.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">{section.label}</span>
                        <span className="block text-[13px] text-muted">{section.description}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Outlet context={context} />
          )}
        </div>
      </div>
    </div>
  );
};
