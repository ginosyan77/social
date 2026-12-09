import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ChevronRight, Hash, TrendingUp } from "lucide-react";
import { Axios } from "../../lib/api";
import { IContext, IResponse } from "../../types";
import { EmptyState, PageHeader } from "../../components/ui";
import { EditPostModal, ErrorBanner, PostCard, PostListSkeleton, apiError, type FeedPost } from "./feed";

/** The API sends hashtags as strings ("#travel"); an object with a count is tolerated too. */
type TrendingHashtag = string | { tag?: string; name?: string; hashtag?: string; count?: number };

interface TrendingData {
  posts: FeedPost[];
  hashtags: TrendingHashtag[];
}

interface Tag {
  name: string;
  count?: number;
}

const toTag = (value: TrendingHashtag): Tag | null => {
  const raw = typeof value === "string" ? value : (value?.tag ?? value?.name ?? value?.hashtag);
  if (typeof raw !== "string") return null;
  const name = raw.replace(/^#+/, "").trim();
  if (!name) return null;
  return { name, count: typeof value === "object" && typeof value.count === "number" ? value.count : undefined };
};

export const Trending = () => {
  const { user } = useOutletContext<IContext>();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchTrending = () => {
    setLoading(true);
    setLoadError("");
    Axios.get<IResponse<Partial<TrendingData> | null>>("/trending")
      .then((res) => {
        const payload = res.data.payload;
        setPosts(Array.isArray(payload?.posts) ? payload.posts : []);
        const seen = new Set<string>();
        setTags(
          (Array.isArray(payload?.hashtags) ? payload.hashtags : [])
            .map(toTag)
            .filter((tag): tag is Tag => !!tag && !seen.has(tag.name) && !!seen.add(tag.name)),
        );
      })
      .catch((err) => setLoadError(apiError(err, "Could not load trending posts.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTrending();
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
    <div className="page-wide">
      <PageHeader title="Trending" subtitle="The posts and hashtags people are engaging with most" />

      {actionError && <ErrorBanner message={actionError} />}

      {loadError && !loading ? (
        <ErrorBanner message={loadError} onRetry={fetchTrending} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
          {/* Hashtags: above the posts on small screens, sticky column on large ones */}
          <aside className="card lg:sticky lg:top-8 lg:order-2" aria-labelledby="trending-tags-title">
            <h2 id="trending-tags-title" className="section-title px-4 pt-4 sm:px-5">
              Popular hashtags
            </h2>
            {loading ? (
              <div className="space-y-3 p-4 sm:p-5" role="status" aria-label="Loading hashtags">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="skeleton h-5 w-full" />
                ))}
              </div>
            ) : tags.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-8 text-center">
                <div className="empty-icon">
                  <Hash className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-ink">No hashtags yet</p>
                <p className="mt-1 text-sm text-muted">Add a #hashtag to a post and it can show up here.</p>
              </div>
            ) : (
              <ol className="py-2">
                {tags.map((tag, index) => (
                  <li key={tag.name}>
                    <Link to={`/profile/hashtag/${encodeURIComponent(tag.name)}`} className="list-row min-h-11 py-2">
                      <span className="w-5 shrink-0 text-[13px] font-medium text-faint tabular-nums">{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">#{tag.name}</span>
                      {tag.count !== undefined && (
                        <span className="shrink-0 text-[13px] text-muted tabular-nums">
                          {tag.count} {tag.count === 1 ? "post" : "posts"}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </aside>

          <section className="min-w-0 lg:order-1 lg:col-span-2" aria-labelledby="trending-posts-title">
            <h2 id="trending-posts-title" className="section-title mb-3">
              Top posts
            </h2>
            {loading ? (
              <PostListSkeleton />
            ) : posts.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="Nothing is trending yet"
                description="Posts with the most likes, comments and reposts will appear here. Check back later."
                action={
                  <Link to="/profile/feed" className="btn btn-secondary">
                    Go to feed
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {posts.map((post, index) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    user={user}
                    fallbackAuthor={post.userId === user.id ? user : null}
                    onChange={replacePost}
                    onEdit={setEditingPost}
                    onDelete={handleDelete}
                    deleting={deletingId === post.id}
                    badge={
                      <span className="chip chip-brand shrink-0 tabular-nums" title={`Trending rank ${index + 1}`}>
                        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />#{index + 1}
                      </span>
                    }
                  />
                ))}
              </div>
            )}
          </section>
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
