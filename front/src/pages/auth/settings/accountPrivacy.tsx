import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { Globe, Lock, UserX } from "lucide-react";
import { Axios } from "../../../lib/api";
import { IContext, IResponse, IUser } from "../../../types";
import { Avatar, EmptyState, Loader } from "../../../components/ui";

/** The verified user carries `isPrivate`, which the shared IUser type does not declare. */
type PrivacyUser = IUser & { isPrivate?: number | boolean };

interface Status {
  type: "success" | "error";
  text: string;
}

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

const fullName = (user: IUser) => `${user.name ?? ""} ${user.surname ?? ""}`.trim() || "User";

const AccountPrivacy: React.FC = () => {
  const { user, setUser } = useOutletContext<IContext>();
  const current = user as PrivacyUser;

  const [isPrivate, setIsPrivate] = useState<boolean>(Number(current.isPrivate) === 1);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  const [blocked, setBlocked] = useState<IUser[]>([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [blockedError, setBlockedError] = useState("");
  const [unblockingId, setUnblockingId] = useState<number | null>(null);

  const loadBlocked = () => {
    setBlockedLoading(true);
    setBlockedError("");
    Axios.get<IResponse<IUser[]>>("/blocked")
      .then((res) => {
        const payload = res.data.payload;
        setBlocked(Array.isArray(payload) ? payload.filter(Boolean) : []);
      })
      .catch((err) => setBlockedError(errorMessage(err, "Could not load blocked people.")))
      .finally(() => setBlockedLoading(false));
  };

  useEffect(() => {
    loadBlocked();
  }, []);

  // The endpoint toggles the value and answers with the new one
  const togglePrivacy = () => {
    if (saving) return;
    setSaving(true);
    setStatus(null);
    Axios.patch<IResponse<number | boolean>>("/account/set")
      .then((res) => {
        const payload = res.data.payload;
        const next = payload === undefined || payload === null ? !isPrivate : Number(payload) === 1;
        setIsPrivate(next);
        const updated: PrivacyUser = { ...user, isPrivate: next ? 1 : 0 };
        setUser(updated);
        setStatus({
          type: "success",
          text: next ? "Your account is now private." : "Your account is now public.",
        });
      })
      .catch((err) =>
        setStatus({ type: "error", text: errorMessage(err, "Could not update your privacy setting. Try again.") }),
      )
      .finally(() => setSaving(false));
  };

  const unblock = (person: IUser) => {
    if (unblockingId !== null) return;
    setUnblockingId(person.id);
    setBlockedError("");
    Axios.post(`/block/${person.id}`)
      .then(() => setBlocked((prev) => prev.filter((p) => p.id !== person.id)))
      .catch((err) => setBlockedError(errorMessage(err, `Could not unblock ${fullName(person)}. Try again.`)))
      .finally(() => setUnblockingId(null));
  };

  const StateIcon = isPrivate ? Lock : Globe;

  return (
    <div>
      <h2 className="section-title">Privacy</h2>
      <p className="mt-1 text-sm text-muted">Choose who can see your posts and follow you.</p>

      <div className="mt-4 flex items-center gap-4 rounded-xl border border-line p-4">
        <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted sm:flex">
          <StateIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="privacy-label" className="text-sm font-semibold text-ink">
            Private account
          </p>
          <p id="privacy-description" className="mt-0.5 text-[13px] text-muted">
            {isPrivate
              ? "Only followers you approve can see your posts. New followers must send a request."
              : "Anyone can see your posts and follow you without a request."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isPrivate}
          aria-labelledby="privacy-label"
          aria-describedby="privacy-description"
          onClick={togglePrivacy}
          disabled={saving}
          className="inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
        >
          <span
            className={`relative block h-7 w-12 rounded-full transition-colors duration-150 ${
              isPrivate ? "bg-brand-600" : "bg-line-strong"
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-surface shadow-sm transition-transform duration-150 ${
                isPrivate ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </span>
        </button>
      </div>

      {status && (
        <div
          className={`alert mt-4 ${status.type === "success" ? "alert-success" : "alert-error"}`}
          role={status.type === "error" ? "alert" : "status"}
        >
          {status.text}
        </div>
      )}

      <div className="divider my-6" />

      <h2 className="section-title">Blocked people</h2>
      <p className="mt-1 text-sm text-muted">
        People you block cannot see your profile, follow you or message you.
      </p>

      {blockedError && (
        <div className="alert alert-error mt-4" role="alert">
          {blockedError}
        </div>
      )}

      <div className="mt-4">
        {blockedLoading ? (
          <Loader label="Loading blocked people" />
        ) : blocked.length === 0 ? (
          blockedError ? (
            <button type="button" className="btn btn-secondary" onClick={loadBlocked}>
              Try again
            </button>
          ) : (
            <EmptyState
              icon={UserX}
              title="No blocked people"
              description="When you block someone from their profile, they will be listed here."
            />
          )
        ) : (
          <ul className="overflow-hidden rounded-xl border border-line">
            {blocked.map((person, index) => (
              <li key={person.id} className={`flex items-center gap-3 px-4 py-3 ${index > 0 ? "divider" : ""}`}>
                <Link to={`/profile/${person.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar src={person.picture} name={fullName(person)} />
                  <span className="truncate text-sm font-medium text-ink">{fullName(person)}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm h-10"
                  onClick={() => unblock(person)}
                  disabled={unblockingId !== null}
                >
                  {unblockingId === person.id ? "Unblocking…" : "Unblock"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AccountPrivacy;
