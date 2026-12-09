import { useEffect, useState, type ReactNode } from "react";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { CircleAlert, Heart, MessageCircle, Newspaper, Pencil, Repeat2, Trash2, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser, Post } from "../../types";
import { mediaUrl } from "../../lib/helpers/image";
import { Avatar, EmptyState, PageHeader, timeAgo } from "../../components/ui";

/** A post as the API returns it (feed, trending, hashtag, own posts, single post). */
export interface PostComment {
  id: number;
  content: string;
  user?: IUser;
  createdAt?: string | number;
}

export type FeedPost = Omit<Post, "picture" | "comments" | "likes"> & {
  picture?: string | null;
  likes?: IUser[];
  comments?: PostComment[];
  likesCount?: number;
  commentsCount?: number;
  score?: number;
};

/** Message from an API error response, or a fallback. */
export const apiError = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as { message?: unknown } | undefined)?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

const HASHTAG = /(#[\p{L}\p{N}_]+)/gu;

/** Post text with #hashtags turned into links. */
export const PostText = ({ text, className = "" }: { text?: string | null; className?: string }) => {
  if (!text) return null;
  const parts: ReactNode[] = text.split(HASHTAG).map((part, index) =>
    index % 2 === 1 ? (
      <Link
        key={index}
        to={`/profile/hashtag/${encodeURIComponent(part.slice(1))}`}
        className="font-medium text-brand-600 hover:text-brand-700 hover:underline"
      >
        {part}
      </Link>
    ) : (
      part
    ),
  );
  return <p className={`text-[15px] break-words whitespace-pre-wrap text-body ${className}`}>{parts}</p>;
};

export const isOwnPost = (post: FeedPost, user?: IUser | null): boolean =>
  !!user && (post.userId === user.id || post.author?.id === user.id);

export const isPostLiked = (post: FeedPost, user?: IUser | null): boolean =>
  post.isLiked ?? (!!user && !!post.likes?.some((like) => like?.id === user.id));

export const likeCount = (post: FeedPost): number => post.likes?.length ?? post.likesCount ?? 0;
export const commentCount = (post: FeedPost): number => post.comments?.length ?? post.commentsCount ?? 0;

/** The post after the current user liked / unliked it. */
export const withLike = (post: FeedPost, user: IUser | null | undefined, liked: boolean): FeedPost => {
  const wasLiked = isPostLiked(post, user);
  if (wasLiked === liked) return { ...post, isLiked: liked };
  const delta = liked ? 1 : -1;
  const next: FeedPost = { ...post, isLiked: liked };
  if (post.likes) {
    const others = post.likes.filter((like) => like?.id !== user?.id);
    if (liked) next.likes = user ? [...others, user] : [...post.likes, {} as IUser];
    else next.likes = others.length < post.likes.length ? others : post.likes.slice(0, -1);
  }
  if (typeof post.likesCount === "number") next.likesCount = Math.max(0, post.likesCount + delta);
  return next;
};

interface PostCardProps {
  post: FeedPost;
  /** Signed-in user: decides ownership and the liked state when the API does not send `isLiked` */
  user?: IUser | null;
  /** Used when the post has no `author` (for example the user's own posts list) */
  fallbackAuthor?: IUser | null;
  onChange: (post: FeedPost) => void;
  onEdit?: (post: FeedPost) => void;
  onDelete?: (post: FeedPost) => void;
  deleting?: boolean;
  /** Extra element in the header, left of the owner actions (for example a rank) */
  badge?: ReactNode;
}

/** The shared post card: author row, text, picture, like / comment / repost actions. */
export const PostCard = ({ post, user, fallbackAuthor, onChange, onEdit, onDelete, deleting, badge }: PostCardProps) => {
  const [liking, setLiking] = useState(false);
  const [reposting, setReposting] = useState(false);
  const [error, setError] = useState("");

  const author = post.author ?? fallbackAuthor ?? null;
  const authorName = author ? `${author.name} ${author.surname}`.trim() : "Unknown user";
  const authorLink = author ? (user && author.id === user.id ? "/profile" : `/profile/${author.id}`) : null;
  const own = isOwnPost(post, user);
  const liked = isPostLiked(post, user);
  const reposted = !!post.isReposted;
  const time = timeAgo(post.createdAt);
  const commentsLink = `/profile/comment/${post.id}`;

  const handleLike = () => {
    if (liking) return;
    setLiking(true);
    setError("");
    Axios.post<IResponse<string>>(`/posts/react/${post.id}`)
      .then((res) => {
        const payload = res.data.payload;
        const nowLiked = payload === "liked" ? true : payload === "unliked" ? false : !liked;
        onChange(withLike(post, user, nowLiked));
      })
      .catch((err) => setError(apiError(err, "Could not update your like. Try again.")))
      .finally(() => setLiking(false));
  };

  const handleRepost = () => {
    if (reposting) return;
    setReposting(true);
    setError("");
    Axios.post<IResponse<string>>(`/posts/repost/${post.id}`)
      .then((res) => {
        const payload = res.data.payload;
        const nowReposted = payload === "reposted" ? true : payload === "unreposted" ? false : !reposted;
        const count = post.repostsCount || 0;
        onChange({
          ...post,
          isReposted: nowReposted,
          repostsCount: nowReposted === reposted ? count : Math.max(0, count + (nowReposted ? 1 : -1)),
        });
      })
      .catch((err) => setError(apiError(err, "Could not repost. Try again.")))
      .finally(() => setReposting(false));
  };

  return (
    <article className="card overflow-hidden">
      <header className="flex items-center gap-3 px-4 pt-4 sm:px-5">
        {authorLink ? (
          <Link to={authorLink} className="shrink-0" aria-label={authorName}>
            <Avatar src={author?.picture} name={authorName} size="md" />
          </Link>
        ) : (
          <Avatar name={authorName} size="md" />
        )}
        <div className="min-w-0 flex-1">
          {authorLink ? (
            <Link to={authorLink} className="block truncate text-[15px] font-semibold text-ink hover:underline">
              {authorName}
            </Link>
          ) : (
            <span className="block truncate text-[15px] font-semibold text-ink">{authorName}</span>
          )}
          {time && <p className="text-[13px] text-muted">{time}</p>}
        </div>
        {badge}
        {own && (onEdit || onDelete) && (
          <div className="flex shrink-0 items-center">
            {onEdit && (
              <button type="button" className="icon-btn" aria-label="Edit post" title="Edit" onClick={() => onEdit(post)}>
                <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="icon-btn hover:bg-danger-soft hover:text-danger"
                aria-label="Delete post"
                title="Delete"
                disabled={deleting}
                onClick={() => onDelete(post)}
              >
                <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </header>

      {post.title && <PostText text={post.title} className="px-4 pt-3 sm:px-5" />}

      {post.picture && (
        <Link to={commentsLink} className="mt-3 block border-y border-line bg-subtle">
          <img
            src={mediaUrl(post.picture)}
            alt={post.title ? `Photo: ${post.title}` : `Photo posted by ${authorName}`}
            loading="lazy"
            className="max-h-[32rem] w-full object-cover"
          />
        </Link>
      )}

      {error && (
        <p className="field-error px-4 sm:px-5" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center gap-1 px-2 py-2 sm:px-3">
        <button
          type="button"
          onClick={handleLike}
          disabled={liking}
          aria-pressed={liked}
          aria-label={liked ? "Unlike" : "Like"}
          className={`btn btn-ghost px-3 tabular-nums ${liked ? "text-like hover:text-like" : ""}`}
        >
          <Heart className={`h-[18px] w-[18px] ${liked ? "fill-like" : ""}`} aria-hidden="true" />
          {likeCount(post)}
        </button>
        <Link to={commentsLink} className="btn btn-ghost px-3 tabular-nums" aria-label="Comments">
          <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
          {commentCount(post)}
        </Link>
        <button
          type="button"
          onClick={handleRepost}
          disabled={reposting}
          aria-pressed={reposted}
          aria-label={reposted ? "Undo repost" : "Repost"}
          className={`btn btn-ghost px-3 tabular-nums ${reposted ? "text-success hover:text-success" : ""}`}
        >
          <Repeat2 className="h-[18px] w-[18px]" aria-hidden="true" />
          {post.repostsCount || 0}
        </button>
      </div>
    </article>
  );
};

/** Placeholder cards shown while a list of posts loads. */
export const PostListSkeleton = ({ count = 3 }: { count?: number }) => (
  <div className="space-y-4" role="status" aria-label="Loading posts">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="card card-pad">
        <div className="flex items-center gap-3">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-36" />
            <div className="skeleton h-3 w-16" />
          </div>
        </div>
        <div className="skeleton mt-4 h-3.5 w-full" />
        <div className="skeleton mt-2 h-3.5 w-2/3" />
        <div className="skeleton mt-4 h-48 w-full rounded-xl" />
      </div>
    ))}
  </div>
);

interface EditPostModalProps {
  post: FeedPost;
  onClose: () => void;
  onSaved: (post: FeedPost) => void;
}

export const EditPostModal = ({ post, onClose, onSaved }: EditPostModalProps) => {
  const [text, setText] = useState(post.title || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const title = text.trim();
  // A post needs text or a picture
  const invalid = !title && !post.picture;

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (saving || invalid) return;
    setSaving(true);
    setError("");
    Axios.patch(`/posts/${post.id}`, { title })
      .then(() => onSaved({ ...post, title, hashtags: title.match(HASHTAG) ?? [] }))
      .catch((err) => {
        setError(apiError(err, "Could not save the post. Try again."));
        setSaving(false);
      });
  };

  return (
    <div className="modal-backdrop" onClick={() => !saving && onClose()}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-post-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSave}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="edit-post-title" className="text-lg font-semibold text-ink">
            Edit post
          </h2>
          <button type="button" className="icon-btn -mr-2" aria-label="Close" onClick={onClose} disabled={saving}>
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <label htmlFor="edit-post-text" className="label">
          Text
        </label>
        <textarea
          id="edit-post-text"
          className={`input ${error ? "input-error" : ""}`}
          rows={4}
          value={text}
          autoFocus
          onChange={(event) => setText(event.target.value)}
          placeholder="What do you want to say?"
        />
        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="field-hint">Use #hashtags to make the post easier to find.</p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || invalid}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
};

/** Inline error banner with an optional retry button. */
export const ErrorBanner = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="alert alert-error mb-4 items-center" role="alert">
    <CircleAlert className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
    <span className="min-w-0 flex-1">{message}</span>
    {onRetry && (
      <button type="button" className="btn btn-sm btn-secondary" onClick={onRetry}>
        Try again
      </button>
    )}
  </div>
);

export const Feed = () => {
  const { user } = useOutletContext<IContext>();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchFeed = () => {
    setLoading(true);
    setLoadError("");
    Axios.get<IResponse<FeedPost[]>>("/feed")
      .then((res) => setPosts(Array.isArray(res.data.payload) ? res.data.payload : []))
      .catch((err) => setLoadError(apiError(err, "Could not load your feed.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  const replacePost = (next: FeedPost) =>
    setPosts((current) => current.map((post) => (post.id === next.id ? next : post)));

  const handleDelete = (post: FeedPost) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setDeletingId(post.id);
    setActionError("");
    Axios.delete(`/posts/${post.id}`)
      .then(() => setPosts((current) => current.filter((item) => item.id !== post.id)))
      .catch((err) => setActionError(apiError(err, "Could not delete the post. Try again.")))
      .finally(() => setDeletingId(null));
  };

  return (
    <div className="page">
      <PageHeader
        title="Feed"
        subtitle="Latest posts from people you follow"
        actions={
          <Link to="/profile/posts" className="btn btn-primary">
            <Pencil className="h-4 w-4" aria-hidden="true" />
            New post
          </Link>
        }
      />

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <PostListSkeleton />
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={fetchFeed} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="Your feed is empty"
          description="Follow people to see their posts here, or share something yourself."
          action={
            <Link to="/profile/search" className="btn btn-secondary">
              Find people
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              user={user}
              onChange={replacePost}
              onEdit={setEditingPost}
              onDelete={handleDelete}
              deleting={deletingId === post.id}
            />
          ))}
        </div>
      )}

      {editingPost && (
        <EditPostModal
          post={editingPost}
          onClose={() => setEditingPost(null)}
          onSaved={(saved) => {
            replacePost(saved);
            setEditingPost(null);
          }}
        />
      )}
    </div>
  );
};
