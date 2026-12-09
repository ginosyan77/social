import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IRequest, IResponse } from "../../types";
import { Avatar, EmptyState, Loader, PageHeader } from "../../components/ui";

export const Requests = () => {
  const { user, setUser } = useOutletContext<IContext>();
  const [requests, setRequests] = useState<IRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  const loadRequests = () => {
    setLoading(true);
    setError("");
    Axios.get<IResponse<IRequest[]>>("/requests")
      .then((res) => {
        const payload = res.data.payload;
        // Skip rows whose sender no longer exists so the list cannot crash on a missing user
        setRequests(Array.isArray(payload) ? payload.filter((request) => request?.user) : []);
      })
      .catch(() => setError("We couldn't load your follow requests."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const respond = async (request: IRequest, action: "accept" | "decline") => {
    if (busyId !== null) return;
    setBusyId(request.id);
    setActionError("");
    try {
      const res = await Axios.patch<IResponse>(`/requests/${action}/${request.id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || `We couldn't ${action} this request.`);
        return;
      }
      setRequests((prev) => prev.filter((item) => item.id !== request.id));
      if (action === "accept") {
        // Keep the follower counter on the profile in sync
        const others = (user.followers || []).filter((follower) => follower.id !== request.user.id);
        setUser({ ...user, followers: [...others, request.user] });
      }
    } catch {
      setActionError(`We couldn't ${action} this request. Please try again.`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Follow requests"
        subtitle={
          loading || error
            ? "People who asked to follow you"
            : requests.length === 0
              ? "No pending requests"
              : `${requests.length} pending ${requests.length === 1 ? "request" : "requests"}`
        }
      />

      {actionError && (
        <p className="alert alert-error mb-4" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <Loader label="Loading requests" />
      ) : error ? (
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={loadRequests}>
            Try again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No follow requests"
          description="When your account is private, people who want to follow you will appear here for approval."
        />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {requests.map((request) => {
            const fullName = `${request.user.name || "Unknown"} ${request.user.surname || ""}`.trim();
            const busy = busyId === request.id;
            return (
              <li key={request.id} className="list-row flex-wrap">
                <Link to={`/profile/${request.user.id}`} className="shrink-0" tabIndex={-1} aria-hidden="true">
                  <Avatar src={request.user.picture} name={fullName} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/profile/${request.user.id}`}
                    className="block truncate text-[15px] font-semibold text-ink hover:underline"
                  >
                    {fullName}
                  </Link>
                  <p className="truncate text-[13px] text-muted">Wants to follow you</p>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-danger-soft"
                    onClick={() => respond(request, "decline")}
                    disabled={busyId !== null}
                    aria-label={`Decline ${fullName}'s request`}
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => respond(request, "accept")}
                    disabled={busyId !== null}
                    aria-label={`Accept ${fullName}'s request`}
                  >
                    {busy ? "Saving…" : "Accept"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
