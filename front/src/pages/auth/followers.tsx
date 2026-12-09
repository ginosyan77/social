import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowLeft, Check, Clock, UserPlus, Users } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser } from "../../types";
import { Avatar, EmptyState, Loader, PageHeader } from "../../components/ui";

export const Followers = () => {
  const { user, setUser } = useOutletContext<IContext>();
  const navigate = useNavigate();
  const [followers, setFollowers] = useState<IUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  const loadFollowers = () => {
    setLoading(true);
    setError("");
    Axios.get<IResponse<IUser[]>>("/followers")
      .then((res) => {
        const payload = res.data.payload;
        setFollowers(Array.isArray(payload) ? payload : []);
      })
      .catch(() => setError("We couldn't load your followers."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFollowers();
  }, []);

  // The list itself may not say whether I follow the person back, so fall back to my own following list
  const isFollowing = (item: IUser) =>
    item.isYouFollowing ?? !!user.following?.some((followed) => followed.id === item.id);

  const handleFollowToggle = async (item: IUser) => {
    if (busyId !== null) return;
    setBusyId(item.id);
    setActionError("");
    try {
      const res = await Axios.post<IResponse>(`/account/follow/${item.id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || "We couldn't update the follow status.");
        return;
      }
      const nowFollowing = res.data.message === "following";
      const nowRequested = res.data.message === "requested";
      setFollowers((prev) =>
        prev.map((follower) =>
          follower.id === item.id ? { ...follower, isYouFollowing: nowFollowing, requested: nowRequested } : follower
        )
      );
      const others = (user.following || []).filter((followed) => followed.id !== item.id);
      setUser({ ...user, following: nowFollowing ? [...others, item] : others });
    } catch {
      setActionError("We couldn't update the follow status. Please try again.");
    } finally {
      setBusyId(null);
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
        title="Followers"
        subtitle={
          loading || error
            ? "People who follow you"
            : `${followers.length} ${followers.length === 1 ? "person follows" : "people follow"} you`
        }
      />

      {actionError && (
        <p className="alert alert-error mb-4" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <Loader label="Loading followers" />
      ) : error ? (
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={loadFollowers}>
            Try again
          </button>
        </div>
      ) : followers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No followers yet"
          description="When someone follows you, they will show up here. Find people you know to get started."
          action={
            <Link to="/profile/search" className="btn btn-primary">
              Find people
            </Link>
          }
        />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {followers.map((item) => {
            const following = isFollowing(item);
            const requested = !following && !!item.requested;
            const fullName = `${item.name} ${item.surname}`;
            return (
              <li key={item.id} className="list-row">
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
                  <p className="truncate text-[13px] text-muted">
                    {following ? "You follow each other" : "Follows you"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleFollowToggle(item)}
                  disabled={busyId !== null}
                  title={following ? "Unfollow" : requested ? "Cancel follow request" : undefined}
                  className={`btn btn-sm shrink-0 ${following || requested ? "btn-secondary" : "btn-soft"}`}
                >
                  {following ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Following
                    </>
                  ) : requested ? (
                    <>
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      Requested
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Follow back
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
