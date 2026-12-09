import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, Hash } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { EmptyState, PageHeader } from "../../components/ui";
import { EditPostModal, ErrorBanner, PostCard, PostListSkeleton, apiError, type FeedPost } from "./feed";

export const Hashtag = () => {
  const { hash } = useParams();
  const navigate = useNavigate();
  const { user } = useOutletContext<IContext>();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // The route gives the tag without "#"; tolerate a pasted one
  const tag = (hash ?? "").replace(/^#+/, "");

  const fetchPosts = () => {
    if (!tag) {
      setPosts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    Axios.get<IResponse<FeedPost[]>>(`/hashtag/${encodeURIComponent(tag)}`)
      .then((res) => setPosts(Array.isArray(res.data.payload) ? res.data.payload : []))
      .catch((err) => {
        setPosts([]);
        setLoadError(apiError(err, "Could not load posts for this hashtag."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPosts();
  }, [tag]);

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/profile/trending");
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

  return (
    <div className="page">
      <button type="button" onClick={goBack} className="btn btn-ghost btn-sm mb-3 -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <PageHeader
        title={`#${tag}`}
        subtitle={
          loading || loadError ? "Posts with this hashtag" : `${posts.length} ${posts.length === 1 ? "post" : "posts"}`
        }
      />

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <PostListSkeleton />
      ) : loadError ? (
        <ErrorBanner message={loadError} onRetry={fetchPosts} />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Hash}
          title="No posts with this hashtag"
          description={`Nobody has posted with #${tag} yet. Add it to a post to start the conversation.`}
          action={
            <Link to="/profile/posts" className="btn btn-secondary">
              Write a post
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
              fallbackAuthor={post.userId === user.id ? user : null}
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
