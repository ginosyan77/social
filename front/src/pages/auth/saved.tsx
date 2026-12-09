import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { EmptyState, PageHeader } from "../../components/ui";
import { EditPostModal, ErrorBanner, PostCard, PostListSkeleton, apiError, type FeedPost } from "./feed";

/** Posts the user saved with the bookmark button, most recently saved first. */
export const Saved = () => {
  const { user } = useOutletContext<IContext>();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchSaved = () => {
    setLoading(true);
    setLoadError("");
    Axios.get<IResponse<FeedPost[]>>("/bookmarks")
      .then((res) => setPosts(Array.isArray(res.data.payload) ? res.data.payload : []))
      .catch((err) => setLoadError(apiError(err, "Could not load your saved posts.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSaved();
  }, []);

  // Unsaving a post takes it off this page
  const replacePost = (next: FeedPost) =>
    setPosts((current) =>
      next.isBookmarked === false
        ? current.filter((post) => post.id !== next.id)
        : current.map((post) => (post.id === next.id ? next : post)),
    );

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
        title="Saved"
        subtitle={
          loading || loadError
            ? "Posts you saved to look at later"
            : `${posts.length} saved ${posts.length === 1 ? "post" : "posts"}, only you can see them`
        }
      />

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <PostListSkeleton count={2} />
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={fetchSaved} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          description="Tap the bookmark on any post to keep it here. Only you can see what you save."
          action={
            <Link to="/profile/feed" className="btn btn-secondary">
              Go to the feed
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
