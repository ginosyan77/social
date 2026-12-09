import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  Ban,
  Check,
  Clock,
  Flag,
  ImageOff,
  Lock,
  MessageCircle,
  MoreHorizontal,
  UserPlus,
  UserX,
} from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { Avatar, EmptyState, Loader } from "../../components/ui";
import { PostGrid, ProfileCover, type ProfilePost, type ProfileUser } from "./profile";

interface AccountData extends ProfileUser {
  available?: boolean;
  connection?: {
    following?: boolean;
    followsMe?: boolean;
    requested?: boolean;
    blockedMe?: boolean;
    didIBlock?: boolean;
  };
  followers?: IUser[];
  following?: IUser[];
  posts?: ProfilePost[];
}

type Dialog = "block" | "report" | null;

export const Account = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useOutletContext<IContext>();

  const [account, setAccount] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [followLoading, setFollowLoading] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  // Guards against a slow response for a previous profile overwriting the current one
  const currentId = useRef(id);
  currentId.current = id;

  const isOwnProfile = !!id && Number(id) === user.id;

  const load = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) {
        setLoading(true);
        setError("");
        setNotFound(false);
      }
      try {
        const res = await Axios.get<IResponse<AccountData>>(`/account/${id}`);
        if (currentId.current !== id) return;
        if (res.data.status === "error" || !res.data.payload) {
          if (!silent) setNotFound(true);
          return;
        }
        setAccount(res.data.payload);
      } catch {
        if (currentId.current === id && !silent) setError("We couldn't load this profile.");
      } finally {
        if (currentId.current === id && !silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    if (isOwnProfile) {
      navigate("/profile", { replace: true });
      return;
    }
    setAccount(null);
    setActionError("");
    setNotice("");
    setMenuOpen(false);
    setDialog(null);
    load();
  }, [id, isOwnProfile, load, navigate]);

  // Close the menu / dialogs with Escape
  useEffect(() => {
    if (!menuOpen && !dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      if (!reportLoading && !blockLoading) setDialog(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, dialog, reportLoading, blockLoading]);

  /** Keep the logged-in user's "following" list (sidebar / own profile counters) in sync. */
  const syncMyFollowing = (isFollowing: boolean) => {
    if (!account) return;
    const others = (user.following || []).filter((item) => item.id !== account.id);
    setUser({
      ...user,
      following: isFollowing ? [...others, account as unknown as IUser] : others,
    });
  };

  const handleFollow = async () => {
    if (!account || followLoading) return;
    setFollowLoading(true);
    setActionError("");
    setNotice("");
    try {
      const res = await Axios.post<IResponse>(`/account/follow/${account.id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || "We couldn't update the follow status.");
        return;
      }
      const message = res.data.message;
      setAccount((prev) =>
        prev
          ? {
              ...prev,
              connection: {
                ...prev.connection,
                following: message === "following",
                requested: message === "requested",
              },
            }
          : prev
      );
      syncMyFollowing(message === "following");
      // Followers count and post visibility depend on the new relationship
      await load(true);
    } catch {
      setActionError("We couldn't update the follow status. Please try again.");
    } finally {
      setFollowLoading(false);
    }
  };

  const handleBlockToggle = async () => {
    if (!account || blockLoading) return;
    setBlockLoading(true);
    setActionError("");
    setNotice("");
    try {
      const res = await Axios.post<IResponse<AccountData | undefined>>(`/block/${account.id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || "We couldn't update the block.");
        return;
      }
      if (res.data.message === "blocked") {
        setAccount((prev) =>
          prev
            ? {
                ...prev,
                available: false,
                connection: {
                  ...prev.connection,
                  following: false,
                  followsMe: false,
                  requested: false,
                  didIBlock: true,
                },
                followers: [],
                following: [],
                posts: [],
              }
            : prev
        );
        // Blocking removes the follow relationship in both directions
        setUser({
          ...user,
          following: (user.following || []).filter((item) => item.id !== account.id),
          followers: (user.followers || []).filter((item) => item.id !== account.id),
        });
      } else if (res.data.payload) {
        setAccount(res.data.payload);
      } else {
        await load(true);
      }
      setDialog(null);
    } catch {
      setActionError("We couldn't update the block. Please try again.");
      setDialog(null);
    } finally {
      setBlockLoading(false);
    }
  };

  const closeReport = () => {
    if (reportLoading) return;
    setDialog(null);
    setReportReason("");
    setReportError("");
  };

  const handleReport = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!account || reportLoading) return;
    const reason = reportReason.trim();
    if (!reason) {
      setReportError("Please tell us why you are reporting this account.");
      return;
    }
    setReportLoading(true);
    setReportError("");
    try {
      const res = await Axios.post<IResponse>(`/report/${account.id}`, { reason });
      if (res.data.status === "error") {
        setReportError(res.data.message || "We couldn't send your report.");
        return;
      }
      setDialog(null);
      setReportReason("");
      setNotice("Thanks, your report was sent. We'll take a look.");
    } catch {
      setReportError("We couldn't send your report. Please try again.");
    } finally {
      setReportLoading(false);
    }
  };

  if (isOwnProfile) return null;

  if (loading) {
    return (
      <div className="page-wide">
        <Loader label="Loading profile" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-wide">
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => load()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (notFound || !account) {
    return (
      <div className="page-wide">
        <EmptyState
          icon={UserX}
          title="Profile not found"
          description="This account doesn't exist or is no longer available."
          action={
            <Link to="/profile/search" className="btn btn-secondary">
              Search people
            </Link>
          }
        />
      </div>
    );
  }

  const connection = account.connection || {};
  const fullName = `${account.name} ${account.surname}`;
  const blockedMe = !!connection.blockedMe;
  const didIBlock = !!connection.didIBlock;
  const blocked = blockedMe || didIBlock || account.available === false;
  const locked = !blocked && !!account.isPrivate && !connection.following;
  const posts = account.posts || [];

  const count = (list?: unknown[]) => (blocked || (locked && !list) ? "–" : list?.length || 0);
  const stats = [
    { label: "posts", value: count(account.posts) },
    { label: "followers", value: count(account.followers) },
    { label: "following", value: count(account.following) },
  ];

  const followButton = connection.following
    ? { label: "Following", icon: Check, primary: false, hint: "Unfollow" }
    : connection.requested
      ? { label: "Requested", icon: Clock, primary: false, hint: "Cancel follow request" }
      : connection.followsMe
        ? { label: "Follow back", icon: UserPlus, primary: true, hint: "Follow back" }
        : { label: "Follow", icon: UserPlus, primary: true, hint: "Follow" };

  return (
    <div className="page-wide">
      <section className="card overflow-hidden">
        <ProfileCover cover={blocked ? null : account.cover} name={fullName} />
        <div className="px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Avatar
              src={blocked ? null : account.picture}
              name={fullName}
              size="2xl"
              className="-mt-16 ring-4 ring-surface"
            />

            <div className="flex flex-wrap items-center gap-2">
              {!blocked && (
                <>
                  <button
                    type="button"
                    onClick={handleFollow}
                    disabled={followLoading}
                    title={followButton.hint}
                    className={`btn ${followButton.primary ? "btn-primary" : "btn-secondary"}`}
                  >
                    <followButton.icon className="h-4 w-4" aria-hidden="true" />
                    {followButton.label}
                  </button>
                  <Link to="/profile/messages" state={{ userId: account.id }} className="btn btn-secondary">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Message
                  </Link>
                </>
              )}
              {didIBlock && (
                <button
                  type="button"
                  onClick={handleBlockToggle}
                  disabled={blockLoading}
                  className="btn btn-secondary"
                >
                  {blockLoading ? "Unblocking…" : "Unblock"}
                </button>
              )}

              <div className="relative">
                <button
                  type="button"
                  className="icon-btn border border-line-strong bg-surface"
                  aria-label="More options"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                </button>
                {menuOpen && (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-10 cursor-default"
                      aria-label="Close menu"
                      tabIndex={-1}
                      onClick={() => setMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-line bg-surface p-1 shadow-pop"
                    >
                      {!didIBlock && (
                        <button
                          type="button"
                          role="menuitem"
                          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-danger hover:bg-danger-soft"
                          onClick={() => {
                            setMenuOpen(false);
                            setDialog("block");
                          }}
                        >
                          <Ban className="h-4 w-4" aria-hidden="true" />
                          Block
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-body hover:bg-subtle hover:text-ink"
                        onClick={() => {
                          setMenuOpen(false);
                          setReportError("");
                          setDialog("report");
                        }}
                      >
                        <Flag className="h-4 w-4" aria-hidden="true" />
                        Report
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <h1 className="page-title break-words">{fullName}</h1>
            {!!account.isPrivate && (
              <span className="chip">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Private
              </span>
            )}
            {!blocked && connection.followsMe && <span className="chip chip-brand">Follows you</span>}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            {stats.map((stat) => (
              <span key={stat.label} className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-ink tabular-nums">{stat.value}</span>
                <span className="text-muted">{stat.label}</span>
              </span>
            ))}
          </div>

          {actionError && (
            <p className="alert alert-error mt-4" role="alert">
              {actionError}
            </p>
          )}
          {notice && (
            <p className="alert alert-success mt-4" role="status">
              {notice}
            </p>
          )}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="account-posts-title">
        {blocked ? (
          <EmptyState
            icon={Ban}
            title={didIBlock ? `You blocked ${account.name}` : "This profile isn't available"}
            description={
              didIBlock
                ? "You can't see each other's posts or message each other while the block is active."
                : "You can't view this account's posts or interact with it."
            }
            action={
              didIBlock ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleBlockToggle}
                  disabled={blockLoading}
                >
                  {blockLoading ? "Unblocking…" : "Unblock"}
                </button>
              ) : undefined
            }
          />
        ) : locked ? (
          <EmptyState
            icon={Lock}
            title="This account is private"
            description={
              connection.requested
                ? `Your follow request was sent. You'll see ${account.name}'s posts once it is accepted.`
                : `Follow ${account.name} to see their posts.`
            }
          />
        ) : (
          <>
            <h2 id="account-posts-title" className="section-title mb-4">
              Posts
            </h2>
            {posts.length === 0 ? (
              <EmptyState
                icon={ImageOff}
                title="No posts yet"
                description={`When ${account.name} shares something, it will show up here.`}
              />
            ) : (
              <PostGrid posts={posts} />
            )}
          </>
        )}
      </section>

      {dialog === "block" && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget && !blockLoading) setDialog(null);
          }}
        >
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="block-title">
            <h2 id="block-title" className="text-lg font-semibold text-ink">
              Block {fullName}?
            </h2>
            <p className="mt-2 text-sm text-muted">
              They won't be able to see your profile, follow you or message you. You will stop following each
              other. You can unblock them at any time.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDialog(null)}
                disabled={blockLoading}
                autoFocus
              >
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleBlockToggle} disabled={blockLoading}>
                {blockLoading ? "Blocking…" : "Block"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialog === "report" && (
        <div
          className="modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeReport();
          }}
        >
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
            onSubmit={handleReport}
          >
            <h2 id="report-title" className="text-lg font-semibold text-ink">
              Report {fullName}
            </h2>
            <p className="mt-2 text-sm text-muted">Your report is private. Tell us what is wrong with this account.</p>
            <div className="mt-4">
              <label htmlFor="report-reason" className="label">
                Reason
              </label>
              <textarea
                id="report-reason"
                value={reportReason}
                onChange={(event) => {
                  setReportReason(event.target.value);
                  if (reportError) setReportError("");
                }}
                placeholder="Spam, harassment, fake account…"
                rows={4}
                maxLength={500}
                autoFocus
                aria-invalid={!!reportError}
                aria-describedby={reportError ? "report-error" : undefined}
                className={`input ${reportError ? "input-error" : ""}`}
              />
              {reportError && (
                <p id="report-error" className="field-error" role="alert">
                  {reportError}
                </p>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={closeReport} disabled={reportLoading}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={reportLoading}>
                {reportLoading ? "Sending…" : "Send report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
