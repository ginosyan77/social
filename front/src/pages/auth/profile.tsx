import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowLeft, Heart, ImagePlus, Lock, MessageCircle, Pencil } from "lucide-react";
import { IContext, IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";
import { mediaUrl } from "../../lib/helpers/image";
import { Avatar, EmptyState } from "../../components/ui";

/** Fields the API sends for a profile that are not part of the shared IUser type. */
export type ProfileUser = Omit<IUser, "login" | "password" | "picture"> & {
  picture?: string | null;
  cover?: string | null;
  isPrivate?: number | boolean;
};

export interface ProfilePost {
  id: number | string;
  title?: string | null;
  picture?: string | null;
  likes?: unknown[];
  comments?: unknown[];
}

/** Cover image, or a neutral block when the user has none. */
export const ProfileCover = ({ cover, name }: { cover?: string | null; name: string }) =>
  cover ? (
    <img
      src={mediaUrl(cover)}
      alt={`${name}'s cover`}
      loading="lazy"
      className="h-40 w-full bg-subtle object-cover sm:h-56"
    />
  ) : (
    <div className="h-40 w-full bg-brand-50 sm:h-56" aria-hidden="true" />
  );

/** Square grid of posts; each tile opens the post. */
export const PostGrid = ({ posts }: { posts: ProfilePost[] }) => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {posts.map((post) => {
      const likes = post.likes?.length || 0;
      const comments = post.comments?.length || 0;
      return (
        <li key={post.id}>
          <Link
            to={`/profile/comment/${post.id}`}
            className="group relative block aspect-square overflow-hidden rounded-2xl border border-line bg-subtle"
            aria-label={post.title ? `Open post: ${post.title}` : "Open post"}
          >
            {post.picture ? (
              <img
                src={mediaUrl(post.picture)}
                alt={post.title || "Post picture"}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center p-4 text-center">
                <span className="line-clamp-5 text-sm break-words text-body">{post.title || "Untitled post"}</span>
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-scrim/60 px-3 py-2 text-[13px] font-medium text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="inline-flex items-center gap-1">
                <Heart className="h-4 w-4" aria-hidden="true" />
                {likes}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {comments}
              </span>
            </span>
          </Link>
        </li>
      );
    })}
  </ul>
);

export const PostGridSkeleton = () => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="status" aria-label="Loading posts">
    {Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="skeleton aspect-square rounded-2xl" />
    ))}
  </div>
);

export const Profile = () => {
  const { user: contextUser } = useOutletContext<IContext>();
  const user = contextUser as ProfileUser;
  const fullName = `${user.name} ${user.surname}`;
  const navigate = useNavigate();

  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPosts = () => {
    setLoading(true);
    setError("");
    Axios.get<IResponse<ProfilePost[]>>("/posts")
      .then((res) => {
        const payload = res.data.payload;
        setPosts(Array.isArray(payload) ? payload : []);
      })
      .catch(() => setError("We couldn't load your posts."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/profile/feed");
  };

  const stats = [
    { label: "posts", value: loading || error ? null : posts.length, to: "/profile/posts" },
    { label: "followers", value: user.followers?.length || 0, to: "/profile/followers" },
    { label: "following", value: user.following?.length || 0, to: "/profile/followings" },
  ];

  return (
    <div className="page-wide">
      <button type="button" onClick={goBack} className="btn btn-ghost btn-sm mb-3 -ml-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <section className="card overflow-hidden">
        <ProfileCover cover={user.cover} name={fullName} />
        <div className="px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Avatar src={user.picture} name={fullName} size="2xl" className="-mt-16 ring-4 ring-surface" />
            <Link to="/profile/settings" className="btn btn-primary">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit profile
            </Link>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <h1 className="page-title break-words">{fullName}</h1>
            {!!user.isPrivate && (
              <span className="chip">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Private
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            {stats.map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                className="-mx-1 inline-flex h-10 items-center gap-1.5 rounded-lg px-1 text-[15px] hover:underline"
              >
                <span className="font-semibold text-ink tabular-nums">{stat.value ?? "–"}</span>
                <span className="text-muted">{stat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="profile-posts-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="profile-posts-title" className="section-title">
            Posts
          </h2>
          {posts.length > 0 && (
            <Link to="/profile/posts" className="link text-sm">
              Manage posts
            </Link>
          )}
        </div>

        {loading ? (
          <PostGridSkeleton />
        ) : error ? (
          <div className="alert alert-error items-center justify-between" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={loadPosts}>
              Try again
            </button>
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={ImagePlus}
            title="No posts yet"
            description="Share a photo or a thought and it will show up here."
            action={
              <Link to="/profile/posts" className="btn btn-secondary">
                Create a post
              </Link>
            }
          />
        ) : (
          <PostGrid posts={posts} />
        )}
      </section>
    </div>
  );
};
