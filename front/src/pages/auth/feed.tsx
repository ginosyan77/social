import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useOutletContext } from "react-router-dom";
import axios from "axios";
import { Bookmark, CircleAlert, Heart, MessageCircle, Newspaper, Pencil, Repeat2, Trash2, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse, IUser, Post } from "../../types";
import { MentionInput, RichText, useMentionField } from "../../lib/mentions";
import { PhotoCarousel, postImages } from "../../components/carousel";
import { Avatar, EmptyState, PageHeader, timeAgo } from "../../components/ui";
import { StoriesBar } from "./stories";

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
  /** Every photo of the post, in order (the first one is also `picture`) */
  images?: string[];
  /** The signed-in user saved this post */
  isBookmarked?: boolean;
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

/** Post text with #hashtags and @mentions turned into links. */
export const PostText = ({ text, className = "" }: { text?: string | null; className?: string }) => {
  if (!text) return null;
  return (
    <p className={`text-[15px] break-words whitespace-pre-wrap text-body ${className}`}>
      <RichText text={text} />
    </p>
  );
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
  /** Replaces the comments dialog (the single post page focuses its own comment box instead) */
  onComments?: () => void;
}

/** The shared post card: author row, text, picture, like / comment / repost actions. */
export const PostCard = ({ post, user, fallbackAuthor, onChange, onEdit, onDelete, deleting, badge, onComments }: PostCardProps) => {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [liking, setLiking] = useState(false);
  const [reposting, setReposting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const author = post.author ?? fallbackAuthor ?? null;
  const images = postImages(post);
  const authorName = author ? `${author.name} ${author.surname}`.trim() : "Unknown user";
  const authorLink = author ? (user && author.id === user.id ? "/profile" : `/profile/${author.id}`) : null;
  const own = isOwnPost(post, user);
  const liked = isPostLiked(post, user);
  const reposted = !!post.isReposted;
  const time = timeAgo(post.createdAt);
  const openComments = () => (onComments ? onComments() : setCommentsOpen(true));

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

  const handleBookmark = () => {
    if (saving) return;
    setSaving(true);
    setError("");
    Axios.post<IResponse<string>>(`/posts/bookmark/${post.id}`)
      .then((res) => {
        if (res.data.status === "error") {
          setError(res.data.message || "Could not save the post. Try again.");
          return;
        }
        onChange({ ...post, isBookmarked: res.data.payload === "saved" });
      })
      .catch((err) => setError(apiError(err, "Could not save the post. Try again.")))
      .finally(() => setSaving(false));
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

      {images.length === 1 && (
        <button
          type="button"
          onClick={openComments}
          aria-label="Open post and comments"
          className="mt-3 block w-full cursor-pointer border-y border-line bg-subtle"
        >
          <PhotoCarousel images={images} alt={`Photo posted by ${authorName}`} className="max-h-[32rem]" />
        </button>
      )}
      {images.length > 1 && (
        <div className="mt-3 cursor-pointer border-y border-line bg-subtle">
          <PhotoCarousel
            images={images}
            alt={`Photos posted by ${authorName}`}
            className="h-[24rem] w-full sm:h-[32rem]"
            onOpen={openComments}
          />
        </div>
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
        <button
          type="button"
          onClick={openComments}
          className="btn btn-ghost px-3 tabular-nums"
          aria-label="Comments"
          aria-haspopup="dialog"
          data-shot="comments"
        >
          <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
          {commentCount(post)}
        </button>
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
        <button
          type="button"
          onClick={handleBookmark}
          disabled={saving}
          aria-pressed={!!post.isBookmarked}
          aria-label={post.isBookmarked ? "Remove from saved" : "Save post"}
          title={post.isBookmarked ? "Saved" : "Save"}
          className={`btn btn-ghost ml-auto px-3 ${post.isBookmarked ? "text-brand-600 hover:text-brand-700" : ""}`}
        >
          <Bookmark className={`h-[18px] w-[18px] ${post.isBookmarked ? "fill-current" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {!onComments && (
        <button
          type="button"
          onClick={openComments}
          className="flex w-full cursor-pointer items-center gap-3 border-t border-line px-4 py-3 text-left text-sm text-muted transition-colors hover:bg-subtle hover:text-body sm:px-5"
        >
          <Avatar src={user?.picture} name="You" size="xs" />
          Add a comment…
        </button>
      )}

      {commentsOpen && (
        <CommentsDialog
          post={post}
          user={user}
          author={author}
          liked={liked}
          liking={liking}
          onLike={handleLike}
          onChange={onChange}
          onClose={() => setCommentsOpen(false)}
        />
      )}
    </article>
  );
};

interface CommentsDialogProps {
  post: FeedPost;
  user?: IUser | null;
  author: IUser | null;
  liked: boolean;
  liking: boolean;
  onLike: () => void;
  onChange: (post: FeedPost) => void;
  onClose: () => void;
}

/** Post with its comments in a dialog: picture on the left, conversation and the comment box on the right. */
const CommentsDialog = ({ post, user, author, liked, liking, onLike, onChange, onClose }: CommentsDialogProps) => {
  const [comments, setComments] = useState<PostComment[]>(post.comments ?? []);
  const [loading, setLoading] = useState(true);
  const field = useMentionField();
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // The card can re-render while a request is running: always report against its latest state
  const latest = useRef({ post, onChange });
  latest.current = { post, onChange };

  const apply = (next: PostComment[]) => {
    setComments(next);
    latest.current.onChange({ ...latest.current.post, comments: next, commentsCount: next.length });
  };

  useEffect(() => {
    let active = true;
    Axios.get<IResponse<FeedPost | null>>(`/posts/${post.id}`)
      .then((res) => {
        const fresh = res.data.payload?.comments;
        if (active && Array.isArray(fresh)) apply(fresh);
      })
      .catch((err) => active && setError(apiError(err, "Could not load the comments.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [post.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const handleSend = (event: React.FormEvent) => {
    event.preventDefault();
    const value = field.value();
    if (!value || sending) return;
    setSending(true);
    setError("");
    Axios.post<IResponse<PostComment | null>>(`/posts/comment/${post.id}`, { text: value })
      .then((res) => {
        const created = res.data.payload;
        if (!created || typeof created !== "object" || created.id === undefined) {
          setError(res.data.message || "Could not send your comment. Try again.");
          return;
        }
        field.reset();
        const comment: PostComment = { ...created, content: created.content ?? value, user: created.user ?? user ?? undefined };
        apply([...comments.filter((item) => item.id !== comment.id), comment]);
        requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }));
      })
      .catch((err) => setError(apiError(err, "Could not send your comment. Try again.")))
      .finally(() => {
        setSending(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      });
  };

  const handleRemove = (comment: PostComment) => {
    if (!window.confirm("Delete this comment?")) return;
    setRemovingId(comment.id);
    setError("");
    Axios.delete(`/posts/comment/${comment.id}`)
      .then(() => apply(comments.filter((item) => item.id !== comment.id)))
      .catch((err) => setError(apiError(err, "Could not delete the comment. Try again.")))
      .finally(() => setRemovingId(null));
  };

  const authorName = author ? `${author.name} ${author.surname}`.trim() : "Unknown user";
  const profileLink = (person?: IUser | null) =>
    person ? (user && person.id === user.id ? "/profile" : `/profile/${person.id}`) : null;
  const authorLink = profileLink(author);
  const ownPost = isOwnPost(post, user);
  const time = timeAgo(post.createdAt);
  const likes = likeCount(post);
  const images = postImages(post);

  return createPortal(
    <div className="modal-backdrop comments-in" onClick={onClose}>
      <button type="button" className="icon-btn absolute top-3 right-3 text-white/80 hover:text-white" aria-label="Close" onClick={onClose}>
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Post by ${authorName}`}
        onClick={(event) => event.stopPropagation()}
        className={`comments-panel-in flex h-[min(88dvh,44rem)] w-full overflow-hidden rounded-3xl border border-line bg-surface shadow-pop ${
          images.length ? "max-w-5xl flex-col md:flex-row" : "max-w-lg flex-col"
        }`}
      >
        {images.length > 0 && (
          <div className="flex h-[34dvh] min-h-0 shrink-0 items-center justify-center bg-black md:h-auto md:w-[56%]">
            <PhotoCarousel images={images} alt={`Photo posted by ${authorName}`} fit="contain" className="h-full w-full" />
          </div>
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
            <Avatar src={author?.picture} name={authorName} size="md" />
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
          </header>

          <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            {post.title && (
              <div className="border-b border-line pb-4">
                <PostText text={post.title} />
              </div>
            )}

            {comments.length === 0 ? (
              loading ? (
                <div className="space-y-4" role="status" aria-label="Loading comments">
                  {[0, 1, 2].map((index) => (
                    <div key={index} className="flex gap-3">
                      <div className="skeleton h-8 w-8 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-3 w-28" />
                        <div className="skeleton h-3 w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center px-4 py-10 text-center">
                  <div className="empty-icon">
                    <MessageCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl text-ink">No comments yet</h3>
                  <p className="mt-1 text-sm text-muted">Start the conversation.</p>
                </div>
              )
            ) : (
              <ul className="space-y-4">
                {comments.map((comment) => {
                  const person = comment.user;
                  const name = person ? `${person.name} ${person.surname}`.trim() : "Unknown user";
                  const link = profileLink(person);
                  const when = timeAgo(comment.createdAt);
                  const canRemove = ownPost || (!!user && person?.id === user.id);
                  return (
                    <li key={comment.id} className="group flex items-start gap-3">
                      <Avatar src={person?.picture} name={name} size="sm" className="mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] break-words whitespace-pre-wrap text-body">
                          {link ? (
                            <Link to={link} className="mr-1.5 font-semibold text-ink hover:underline">
                              {name}
                            </Link>
                          ) : (
                            <span className="mr-1.5 font-semibold text-ink">{name}</span>
                          )}
                          <RichText text={comment.content} />
                        </p>
                        {when && <p className="mt-0.5 text-xs text-muted">{when}</p>}
                      </div>
                      {canRemove && (
                        <button
                          type="button"
                          className="icon-btn -my-1 opacity-60 hover:bg-danger-soft hover:text-danger hover:opacity-100 focus-visible:opacity-100"
                          aria-label="Delete comment"
                          title="Delete comment"
                          disabled={removingId === comment.id}
                          onClick={() => handleRemove(comment)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="shrink-0 border-t border-line px-2 py-1.5 sm:px-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onLike}
                disabled={liking}
                aria-pressed={liked}
                aria-label={liked ? "Unlike" : "Like"}
                className={`btn btn-ghost px-3 ${liked ? "text-like hover:text-like" : ""}`}
              >
                <Heart className={`h-5 w-5 ${liked ? "fill-like" : ""}`} aria-hidden="true" />
              </button>
              <p className="text-sm text-body tabular-nums">
                <span className="font-semibold text-ink">{likes}</span> {likes === 1 ? "like" : "likes"}
                <span className="mx-2 text-muted">·</span>
                <span className="font-semibold text-ink">{comments.length}</span>{" "}
                {comments.length === 1 ? "comment" : "comments"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSend} className="shrink-0 border-t border-line px-4 py-3 sm:px-5">
            {error && (
              <p className="field-error mt-0 mb-2" role="alert">
                {error}
              </p>
            )}
            <div className="flex items-center gap-3">
              <Avatar src={user?.picture} name="You" size="sm" className="shrink-0" />
              <label htmlFor={`comment-${post.id}`} className="sr-only">
                Your comment
              </label>
              <MentionInput
                field={field}
                id={`comment-${post.id}`}
                inputRef={inputRef}
                placement="top"
                className="h-11 w-full min-w-0 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
                placeholder="Add a comment… Type @ to mention someone"
                maxLength={500}
              />
              <button
                type="submit"
                className="shrink-0 cursor-pointer px-1 text-sm font-semibold text-brand-600 transition-opacity hover:text-brand-700 disabled:cursor-default disabled:opacity-40"
                disabled={sending || !field.text.trim()}
              >
                {sending ? "Posting…" : "Post"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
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
  const field = useMentionField(post.title || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const title = field.value();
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
        <MentionInput
          field={field}
          multiline
          rows={4}
          id="edit-post-text"
          className={`input ${error ? "input-error" : ""}`}
          autoFocus
          placeholder="What do you want to say?"
        />
        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : (
          <p className="field-hint">Use #hashtags to make the post easier to find and @ to mention people.</p>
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

const FEED_PAGE_SIZE = 10;

export const Feed = () => {
  const { user } = useOutletContext<IContext>();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  // Infinite scroll: the id of the last post loaded, null once the end is reached
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);

  const fetchFeed = () => {
    setLoading(true);
    setLoadError("");
    setMoreError("");
    Axios.get<IResponse<FeedPost[]> & { nextCursor?: number | null }>("/feed", { params: { limit: FEED_PAGE_SIZE } })
      .then((res) => {
        setPosts(Array.isArray(res.data.payload) ? res.data.payload : []);
        setNextCursor(res.data.nextCursor ?? null);
      })
      .catch((err) => setLoadError(apiError(err, "Could not load your feed.")))
      .finally(() => setLoading(false));
  };

  const loadMore = useCallback(() => {
    if (nextCursor === null || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setMoreError("");
    Axios.get<IResponse<FeedPost[]> & { nextCursor?: number | null }>("/feed", {
      params: { limit: FEED_PAGE_SIZE, cursor: nextCursor },
    })
      .then((res) => {
        const page = Array.isArray(res.data.payload) ? res.data.payload : [];
        // A post can shift between pages when something new was posted meanwhile: never show it twice
        setPosts((current) => [...current, ...page.filter((post) => !current.some((item) => item.id === post.id))]);
        setNextCursor(res.data.nextCursor ?? null);
      })
      .catch((err) => setMoreError(apiError(err, "Could not load more posts.")))
      .finally(() => {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      });
  }, [nextCursor]);

  useEffect(() => {
    fetchFeed();
  }, []);

  // Load the next page shortly before the end of the list comes into view
  useEffect(() => {
    const el = sentinel.current;
    if (!el || nextCursor === null || moreError) return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMore(), {
      rootMargin: "600px 0px",
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, nextCursor, moreError, posts.length]);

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

      <StoriesBar />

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

          <div ref={sentinel} aria-hidden="true" />
          {loadingMore && <PostListSkeleton count={1} />}
          {moreError && <ErrorBanner message={moreError} onRetry={loadMore} />}
          {nextCursor === null && posts.length > FEED_PAGE_SIZE && (
            <p className="py-6 text-center text-sm text-muted">You’re all caught up.</p>
          )}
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
