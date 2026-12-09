import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ChevronLeft, ChevronRight, GalleryVerticalEnd, ImagePlus, X } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { Avatar, EmptyState, PageHeader } from "../../components/ui";
import { EditPostModal, ErrorBanner, PostCard, PostListSkeleton, apiError, type FeedPost } from "./feed";
import { MentionInput, useMentionField } from "../../lib/mentions";

/** Photos one post can have (the API refuses more) */
const MAX_PHOTOS = 10;

interface SelectedPhoto {
  file: File;
  url: string;
}

export const Posts = () => {
  const { user } = useOutletContext<IContext>();
  const picInput = useRef<HTMLInputElement | null>(null);

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const field = useMentionField();
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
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

  // Release the previews' object URLs when the page is left
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), []);

  const clearPhotos = () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url));
    setPhotos([]);
    if (picInput.current) picInput.current.value = "";
  };

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(photos[index].url);
    setPhotos((current) => current.filter((_, position) => position !== index));
  };

  /** Moves a photo one place left (-1) or right (1); the first photo is the cover */
  const movePhoto = (index: number, step: -1 | 1) =>
    setPhotos((current) => {
      const next = [...current];
      const target = index + step;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const handlePhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // allow picking the same file again
    if (!files.length) return;
    const images = files.filter((file) => file.type.startsWith("image/"));
    const room = MAX_PHOTOS - photos.length;
    const added = images.slice(0, Math.max(0, room));
    setFormError(
      images.length < files.length
        ? "Only image files can be added."
        : images.length > room
          ? `A post can have at most ${MAX_PHOTOS} photos.`
          : "",
    );
    setPhotos((current) => [...current, ...added.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const content = field.value();
  const canSubmit = (content.length > 0 || photos.length > 0) && !submitting;

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setFormError("");

    const form = new FormData();
    form.append("content", content);
    photos.forEach((photo) => form.append("photos", photo.file));

    Axios.post<IResponse<unknown>>("/posts", form)
      .then((res) => {
        field.reset();
        clearPhotos();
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
            <MentionInput
              field={field}
              multiline
              rows={3}
              id="post-text"
              className="input"
              placeholder="What's on your mind? Add #hashtags, or type @ to mention someone."
              disabled={submitting}
            />

            {photos.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Selected photos">
                {photos.map((photo, index) => (
                  <li
                    key={photo.url}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-subtle"
                  >
                    <img src={photo.url} alt={`Selected photo ${index + 1}`} className="h-full w-full object-cover" />
                    {index === 0 && photos.length > 1 && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      disabled={submitting}
                      className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                      aria-label={`Remove photo ${index + 1}`}
                      title="Remove photo"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {photos.length > 1 && (
                      <div className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => movePhoto(index, -1)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                            aria-label={`Move photo ${index + 1} earlier`}
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {index < photos.length - 1 && (
                          <button
                            type="button"
                            onClick={() => movePhoto(index, 1)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                            aria-label={`Move photo ${index + 1} later`}
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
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
                disabled={submitting || photos.length >= MAX_PHOTOS}
              >
                <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
                {photos.length ? `Add photos (${photos.length}/${MAX_PHOTOS})` : "Add photos"}
              </button>
              <input
                ref={picInput}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotos}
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
