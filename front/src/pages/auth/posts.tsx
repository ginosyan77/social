import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { GalleryVerticalEnd, ImagePlus, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { Avatar, EmptyState, PageHeader } from "../../components/ui";
import { EditPostModal, ErrorBanner, PostCard, PostListSkeleton, apiError, type FeedPost } from "./feed";

export const Posts = () => {
  const { user } = useOutletContext<IContext>();
  const picInput = useRef<HTMLInputElement | null>(null);

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  /** `silent` refreshes the list without replacing it by the loading state. */
  const fetchPosts = (silent = false) => {
    if (!silent) {
      setLoading(true);
      setLoadError("");
    }
    return Axios.get<IResponse<FeedPost[]>>("/posts")
      .then((res) => {
        setPosts(Array.isArray(res.data.payload) ? res.data.payload : []);
        setLoadError("");
      })
      .catch((err) => {
        if (!silent) setLoadError(apiError(err, "Could not load your posts."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Release the preview's object URL when it is replaced or the page is left
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const clearPhoto = () => {
    setPhoto(null);
    setPreview("");
    if (picInput.current) picInput.current.value = "";
  };

  const handlePhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Choose an image file.");
      event.target.value = "";
      return;
    }
    setFormError("");
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const content = text.trim();
  const canSubmit = (content.length > 0 || !!photo) && !submitting;

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setFormError("");

    const form = new FormData();
    form.append("content", content);
    if (photo) form.append("photo", photo);

    Axios.post<IResponse<unknown>>("/posts", form)
      .then((res) => {
        setText("");
        clearPhoto();
        // Show the new post right away when the API returns it, then sync with the server
        const created = res.data.payload as Partial<FeedPost> | null;
        if (created && typeof created === "object" && created.id !== undefined && "title" in created) {
          const post: FeedPost = { likes: [], comments: [], repostsCount: 0, ...(created as FeedPost) };
          setPosts((current) => [post, ...current.filter((item) => item.id !== post.id)]);
        }
        return fetchPosts(true);
      })
      .catch((err) => setFormError(apiError(err, "Could not publish the post. Try again.")))
      .finally(() => setSubmitting(false));
  };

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

  const userName = `${user.name} ${user.surname}`;

  return (
    <div className="page">
      <PageHeader title="Posts" subtitle="Share an update and manage what you have posted" />

      {/* Composer */}
      <form onSubmit={handleCreate} className="card card-pad mb-6">
        <div className="flex gap-3">
          <Avatar src={user.picture} name={userName} size="md" className="hidden sm:block" />
          <div className="min-w-0 flex-1">
            <label htmlFor="post-text" className="sr-only">
              Post text
            </label>
            <textarea
              id="post-text"
              className="input"
              rows={3}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="What's on your mind? Add #hashtags to reach more people."
              disabled={submitting}
            />

            {preview && (
              <div className="relative mt-3 overflow-hidden rounded-xl border border-line bg-subtle">
                <img src={preview} alt="Selected photo preview" className="max-h-80 w-full object-cover" />
                <button
                  type="button"
                  onClick={clearPhoto}
                  disabled={submitting}
                  className="icon-btn absolute top-2 right-2 border border-line bg-surface text-ink shadow-card"
                  aria-label="Remove photo"
                  title="Remove photo"
                >
                  <X className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            )}

            {formError && (
              <p className="field-error" role="alert">
                {formError}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                className="btn btn-ghost -ml-2 px-3"
                onClick={() => picInput.current?.click()}
                disabled={submitting}
              >
                <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
                {photo ? "Change photo" : "Add photo"}
              </button>
              <input
                ref={picInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhoto}
                tabIndex={-1}
                aria-hidden="true"
              />
              <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
                {submitting ? "Posting…" : "Post"}
              </button>
            </div>
          </div>
        </div>
      </form>

      <h2 className="section-title mb-3">
        Your posts
        {!loading && !loadError && posts.length > 0 && (
          <span className="ml-2 text-sm font-normal text-muted">{posts.length}</span>
        )}
      </h2>

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <PostListSkeleton count={2} />
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={() => fetchPosts()} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={GalleryVerticalEnd}
          title="No posts yet"
          description="Write a few words or add a photo above. Your posts will show up here."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={{ ...post, userId: post.userId ?? user.id }}
              user={user}
              fallbackAuthor={user}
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
