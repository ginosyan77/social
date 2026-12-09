import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowLeft, UserCheck } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { Avatar, EmptyState, Loader, PageHeader } from "../../components/ui";

export const Followings = () => {
  const { user, setUser } = useOutletContext<IContext>();
  const navigate = useNavigate();
  const [following, setFollowing] = useState<IUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  const loadFollowing = () => {
    setLoading(true);
    setError("");
    Axios.get<IResponse<IUser[]>>("/following")
      .then((res) => {
        const payload = res.data.payload;
        setFollowing(Array.isArray(payload) ? payload : []);
      })
      .catch(() => setError("We couldn't load the people you follow."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFollowing();
  }, []);

  const handleUnfollow = async (id: number) => {
    if (busyId !== null) return;
    setBusyId(id);
    setActionError("");
    try {
      const res = await Axios.post<IResponse>(`/account/follow/${id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || "We couldn't unfollow this person.");
        return;
      }
      // The endpoint is a toggle: only drop the row when the server really unfollowed
      if (res.data.message === "following" || res.data.message === "requested") {
        loadFollowing();
        return;
      }
      setFollowing((prev) => prev.filter((item) => item.id !== id));
      setUser({ ...user, following: (user.following || []).filter((item) => item.id !== id) });
    } catch {
      setActionError("We couldn't unfollow this person. Please try again.");
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/profile");
  };

  return (
    <div className="page">
      <button type="button" onClick={goBack} className="btn btn-ghost btn-sm mb-3 -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <PageHeader
        title="Following"
        subtitle={
          loading || error
            ? "People you follow"
            : `You follow ${following.length} ${following.length === 1 ? "person" : "people"}`
        }
      />

      {actionError && (
        <p className="alert alert-error mb-4" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <Loader label="Loading" />
      ) : error ? (
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={loadFollowing}>
            Try again
          </button>
        </div>
      ) : following.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="You aren't following anyone yet"
          description="Follow people to see their posts in your feed."
          action={
            <Link to="/profile/search" className="btn btn-primary">
              Find people
            </Link>
          }
        />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {following.map((item) => {
            const fullName = `${item.name} ${item.surname}`;
            const confirming = confirmId === item.id;
            const followsMe =
              item.isFollowingYou ?? !!user.followers?.some((follower) => follower.id === item.id);
            return (
              <li key={item.id} className="list-row flex-wrap">
                <Link to={`/profile/${item.id}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                  <Avatar src={item.picture} name={fullName} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/profile/${item.id}`}
                    className="block truncate text-[15px] font-semibold text-ink hover:underline"
                  >
                    {fullName}
                  </Link>
                  <p className="truncate text-[13px] text-muted">{followsMe ? "Follows you back" : "Following"}</p>
                </div>
                {confirming ? (
                  <div className="ml-auto flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setConfirmId(null)}
                      disabled={busyId !== null}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger-soft"
                      onClick={() => handleUnfollow(item.id)}
                      disabled={busyId !== null}
                      autoFocus
                    >
                      {busyId === item.id ? "Unfollowing…" : "Unfollow"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary shrink-0"
                    onClick={() => setConfirmId(item.id)}
                    disabled={busyId !== null}
                    aria-label={`Unfollow ${fullName}`}
                  >
                    Unfollow
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
