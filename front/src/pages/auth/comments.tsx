import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, FileQuestion, MessageCircle, Trash2 } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { Avatar, EmptyState, PageHeader, timeAgo } from "../../components/ui";
import {
  EditPostModal,
  ErrorBanner,
  PostCard,
  PostListSkeleton,
  apiError,
  isOwnPost,
  type FeedPost,
  type PostComment,
} from "./feed";

export const Comment = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useOutletContext<IContext>();

  const [post, setPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchPost = () => {
    if (!id) return;
    setLoading(true);
    setLoadError("");
    Axios.get<IResponse<FeedPost | null>>(`/posts/${id}`)
      .then((res) => {
        const payload = res.data.payload;
        if (payload && typeof payload === "object") setPost(payload);
        else {
          setPost(null);
          setLoadError(res.data.message || "This post does not exist or was deleted.");
        }
      })
      .catch((err) => {
        setPost(null);
        setLoadError(apiError(err, "Could not load this post."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setPost(null);
    setText("");
    setCommentError("");
    setActionError("");
    fetchPost();
  }, [id]);

  const goBack = () => {
    // A page opened directly (no history inside the app) falls back to the feed
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/profile/feed");
  };

  const handleComment = (event: React.FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!post || !value || sending) return;
    setSending(true);
    setCommentError("");
    Axios.post<IResponse<PostComment | null>>(`/posts/comment/${post.id}`, { text: value })
      .then((res) => {
        setText("");
        const created = res.data.payload;
        if (created && typeof created === "object" && created.id !== undefined) {
          const comment: PostComment = {
            ...created,
            content: created.content ?? value,
            user: created.user ?? user,
          };
          setPost((current) =>
            current
              ? {
                  ...current,
                  comments: [...(current.comments ?? []).filter((item) => item.id !== comment.id), comment],
                }
              : current,
          );
        } else {
          // The API did not return the comment: reload the post to show it
          return Axios.get<IResponse<FeedPost | null>>(`/posts/${post.id}`).then((fresh) => {
            if (fresh.data.payload) setPost(fresh.data.payload);
          });
        }
      })
      .catch((err) => setCommentError(apiError(err, "Could not send your comment. Try again.")))
      .finally(() => setSending(false));
  };

  const handleRemoveComment = (comment: PostComment) => {
    if (!window.confirm("Delete this comment?")) return;
    setRemovingId(comment.id);
    setCommentError("");
    Axios.delete(`/posts/comment/${comment.id}`)
      .then(() =>
        setPost((current) =>
          current
            ? { ...current, comments: (current.comments ?? []).filter((item) => item.id !== comment.id) }
            : current,
        ),
      )
      .catch((err) => setCommentError(apiError(err, "Could not delete the comment. Try again.")))
      .finally(() => setRemovingId(null));
  };

  const handleDeletePost = (target: FeedPost) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setDeleting(true);
    setActionError("");
    Axios.delete(`/posts/${target.id}`)
      .then(() => navigate("/profile/posts", { replace: true }))
      .catch((err) => {
        setActionError(apiError(err, "Could not delete the post. Try again."));
        setDeleting(false);
      });
  };

  const comments = post?.comments ?? [];
  const ownPost = !!post && isOwnPost(post, user);

  return (
    <div className="page">
      <button type="button" onClick={goBack} className="btn btn-ghost btn-sm mb-3 -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <PageHeader title="Post" />

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <PostListSkeleton count={1} />
      ) : !post ? (
        <EmptyState
          icon={FileQuestion}
          title="Post unavailable"
          description={loadError || "This post does not exist or was deleted."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn btn-secondary" onClick={fetchPost}>
                Try again
              </button>
              <Link to="/profile/feed" className="btn btn-ghost">
                Go to feed
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <PostCard
            post={post}
            user={user}
            fallbackAuthor={post.userId === user.id ? user : null}
            onChange={setPost}
            onEdit={() => setEditing(true)}
            onDelete={handleDeletePost}
            deleting={deleting}
            onComments={() => document.getElementById("comment-text")?.focus()}
          />

          <section className="card" aria-labelledby="comments-title">
            <div className="card-pad">
              <h2 id="comments-title" className="section-title">
                Comments
                {comments.length > 0 && <span className="ml-2 text-sm font-normal text-muted">{comments.length}</span>}
              </h2>

              <form onSubmit={handleComment} className="mt-4 flex items-start gap-3">
                <Avatar
                  src={user.picture}
                  name={`${user.name} ${user.surname}`}
                  size="md"
                  className="hidden sm:block"
                />
                <div className="min-w-0 flex-1">
                  <label htmlFor="comment-text" className="sr-only">
                    Your comment
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="comment-text"
                      type="text"
                      className={`input h-10 ${commentError ? "input-error" : ""}`}
                      placeholder="Write a comment"
                      autoComplete="off"
                      value={text}
                      onChange={(event) => setText(event.target.value)}
                      disabled={sending}
                    />
                    <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
                      {sending ? "Sending…" : "Send"}
                    </button>
                  </div>
                  {commentError && (
                    <p className="field-error" role="alert">
                      {commentError}
                    </p>
                  )}
                </div>
              </form>
            </div>

            <div className="divider" />

            {comments.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <div className="empty-icon">
                  <MessageCircle className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-ink">No comments yet</h3>
                <p className="mt-1 text-sm text-muted">Be the first to say something about this post.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {comments.map((comment) => {
                  const author = comment.user;
                  const name = author ? `${author.name} ${author.surname}`.trim() : "Unknown user";
                  const link = author ? (author.id === user.id ? "/profile" : `/profile/${author.id}`) : null;
                  const time = timeAgo(comment.createdAt);
                  const canRemove = ownPost || author?.id === user.id;
                  return (
                    <li key={comment.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                      {link ? (
                        <Link to={link} className="shrink-0" aria-label={name}>
                          <Avatar src={author?.picture} name={name} size="sm" />
                        </Link>
                      ) : (
                        <Avatar name={name} size="sm" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          {link ? (
                            <Link to={link} className="truncate text-sm font-semibold text-ink hover:underline">
                              {name}
                            </Link>
                          ) : (
                            <span className="truncate text-sm font-semibold text-ink">{name}</span>
                          )}
                          {time && <span className="shrink-0 text-[13px] text-muted">{time}</span>}
                        </div>
                        <p className="mt-0.5 text-[15px] break-words whitespace-pre-wrap text-body">
                          {comment.content}
                        </p>
                      </div>
                      {canRemove && (
                        <button
                          type="button"
                          className="icon-btn -my-1 hover:bg-danger-soft hover:text-danger"
                          aria-label="Delete comment"
                          title="Delete comment"
                          disabled={removingId === comment.id}
                          onClick={() => handleRemoveComment(comment)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {editing && post && (
        <EditPostModal
          post={post}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setPost(saved);
            setEditing(false);
          }}
        />
      )}
    </div>
  );
};
