import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Heart, MessageCircle, Repeat2, UserPlus, type LucideIcon } from "lucide-react";
import { Axios } from "../../lib/api";
import { IResponse } from "../../types";
import { mediaUrl } from "../../lib/helpers/image";
import { Avatar, EmptyState, Loader, PageHeader, timeAgo } from "../../components/ui";
import { plainText } from "../../lib/mentions";

type ActivityFilter = "all" | "likes" | "comments" | "follows" | "reposts";
type ActivityKind = "like" | "comment" | "follow" | "repost";

interface ActivityUser {
  id: number;
  name: string;
  surname: string;
  picture?: string | null;
}

interface IActivity {
  id: string | number;
  type: ActivityKind;
  fromUser?: ActivityUser | null;
  post?: { id: number | string; picture?: string | null; title?: string | null } | null;
  targetUser?: ActivityUser | null;
  comment?: { content: string } | null;
  createdAt: number | string;
}

const FILTERS: { type: ActivityFilter; label: string }[] = [
  { type: "all", label: "All" },
  { type: "likes", label: "Likes" },
  { type: "comments", label: "Comments" },
  { type: "follows", label: "Follows" },
  { type: "reposts", label: "Reposts" },
];

const KIND: Record<ActivityKind, { icon: LucideIcon; className: string }> = {
  like: { icon: Heart, className: "bg-like text-white" },
  comment: { icon: MessageCircle, className: "bg-brand-600 text-on-brand" },
  follow: { icon: UserPlus, className: "bg-ink text-canvas" },
  repost: { icon: Repeat2, className: "bg-success text-canvas" },
};

const fullName = (user?: ActivityUser | null) => (user ? `${user.name} ${user.surname}`.trim() : "Someone");

export const ActivityFeed = () => {
  const [activities, setActivities] = useState<IActivity[]>([]);
  const [filterType, setFilterType] = useState<ActivityFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore the response of a previous filter that arrives late
    let cancelled = false;
    setLoading(true);
    setError("");

    Axios.get<IResponse<IActivity[]>>("/activity", { params: { type: filterType } })
      .then((res) => {
        if (cancelled) return;
        const payload = res.data.payload;
        setActivities(Array.isArray(payload) ? payload : []);
      })
      .catch(() => {
        if (cancelled) return;
        setActivities([]);
        setError("We couldn't load the activity.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filterType, reloadKey]);

  const targetPath = (activity: IActivity) => {
    if (activity.post?.id !== undefined && activity.post?.id !== null) return `/profile/comment/${activity.post.id}`;
    if (activity.targetUser) return `/profile/${activity.targetUser.id}`;
    if (activity.fromUser) return `/profile/${activity.fromUser.id}`;
    return "/profile/activity";
  };

  const describe = (activity: IActivity) => {
    switch (activity.type) {
      case "like":
        return <>liked a post</>;
      case "comment":
        return <>commented on a post</>;
      case "repost":
        return <>reposted a post</>;
      case "follow":
        return (
          <>
            started following{" "}
            <span className="font-semibold text-ink">
              {activity.targetUser ? fullName(activity.targetUser) : "someone"}
            </span>
          </>
        );
      default:
        return <>did something new</>;
    }
  };

  return (
    <div className="page">
      <PageHeader title="Activity" subtitle="What the people you follow have been doing" />

      <div className="tabs mb-4" role="tablist" aria-label="Activity type">
        {FILTERS.map((filter) => (
          <button
            key={filter.type}
            type="button"
            role="tab"
            aria-selected={filterType === filter.type}
            onClick={() => setFilterType(filter.type)}
            className={`tab ${filterType === filter.type ? "tab-active" : ""}`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader label="Loading activity" />
      ) : error ? (
        <div className="alert alert-error items-center justify-between" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title={filterType === "all" ? "No activity yet" : `No ${filterType} yet`}
          description="Follow more people to see their likes, comments and new connections here."
          action={
            filterType === "all" ? (
              <Link to="/profile/search" className="btn btn-primary">
                Find people
              </Link>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => setFilterType("all")}>
                Show all activity
              </button>
            )
          }
        />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {activities.map((activity) => {
            const kind = KIND[activity.type];
            const actor = fullName(activity.fromUser);
            return (
              <li key={`${activity.type}-${activity.id}`}>
                <Link to={targetPath(activity)} className="list-row items-start">
                  <span className="relative shrink-0">
                    <Avatar src={activity.fromUser?.picture} name={actor} />
                    {kind && (
                      <span
                        className={`absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-surface ${kind.className}`}
                      >
                        <kind.icon className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] break-words text-body">
                      <span className="font-semibold text-ink">{actor}</span> {describe(activity)}
                    </span>
                    {activity.comment?.content && (
                      <span className="mt-0.5 line-clamp-2 block text-sm break-words text-muted">
                        “{plainText(activity.comment.content)}”
                      </span>
                    )}
                    {!activity.comment?.content && activity.post?.title && (
                      <span className="mt-0.5 line-clamp-1 block text-sm break-words text-muted">
                        {plainText(activity.post.title)}
                      </span>
                    )}
                    <span className="mt-0.5 block text-[13px] text-faint">{timeAgo(activity.createdAt)}</span>
                  </span>

                  {activity.post?.picture && (
                    <img
                      src={mediaUrl(activity.post.picture)}
                      alt={activity.post.title || "Post picture"}
                      loading="lazy"
                      className="h-12 w-12 shrink-0 rounded-lg border border-line bg-subtle object-cover"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
