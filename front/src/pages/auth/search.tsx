import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Check, Clock, Hash, Heart, MessageCircle, Search as SearchIcon, SearchX, UserPlus, X } from "lucide-react";
import { IContext, IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";
import { mediaUrl } from "../../lib/helpers/image";
import { useDebounce } from "../../lib/hooks/useDebounce";
import { Avatar, EmptyState, Loader, PageHeader } from "../../components/ui";

type SearchType = "all" | "users" | "posts" | "hashtags";

interface SearchPost {
  id: number | string;
  title?: string | null;
  picture?: string | null;
  author?: Pick<IUser, "id" | "name" | "surname" | "picture">;
  likes?: unknown[];
  comments?: unknown[];
}

interface SearchResults {
  users: IUser[];
  posts: SearchPost[];
  hashtags: string[];
}

const EMPTY: SearchResults = { users: [], posts: [], hashtags: [] };

const TABS: { type: SearchType; label: string }[] = [
  { type: "all", label: "All" },
  { type: "users", label: "People" },
  { type: "posts", label: "Posts" },
  { type: "hashtags", label: "Hashtags" },
];

export const Search = () => {
  const { user: me, setUser } = useOutletContext<IContext>();

  const [text, setText] = useState("");
  const searchText = useDebounce(text.trim(), 400);
  const [searchType, setSearchType] = useState<SearchType>("all");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!searchText) {
      setResults(EMPTY);
      setLoading(false);
      setError("");
      return;
    }

    // Ignore the response of an older query that arrives after a newer one
    let cancelled = false;
    setLoading(true);
    setError("");

    Axios.get<IResponse<Partial<SearchResults>>>(`/search-all/${encodeURIComponent(searchText)}`, {
      params: { type: searchType },
    })
      .then((res) => {
        if (cancelled) return;
        const payload = res.data.payload || {};
        setResults({
          users: Array.isArray(payload.users) ? payload.users : [],
          posts: Array.isArray(payload.posts) ? payload.posts : [],
          hashtags: Array.isArray(payload.hashtags) ? payload.hashtags : [],
        });
      })
      .catch(() => {
        if (cancelled) return;
        setResults(EMPTY);
        setError("Search failed. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchText, searchType]);

  const handleFollow = async (target: IUser) => {
    if (busyId !== null) return;
    setBusyId(target.id);
    setActionError("");
    try {
      const res = await Axios.post<IResponse>(`/account/follow/${target.id}`);
      if (res.data.status === "error") {
        setActionError(res.data.message || "We couldn't update the follow status.");
        return;
      }
      const nowFollowing = res.data.message === "following";
      const nowRequested = res.data.message === "requested";
      setResults((prev) => ({
        ...prev,
        users: prev.users.map((item) =>
          item.id === target.id ? { ...item, isYouFollowing: nowFollowing, requested: nowRequested } : item
        ),
      }));
      const others = (me.following || []).filter((item) => item.id !== target.id);
      setUser({ ...me, following: nowFollowing ? [...others, target] : others });
    } catch {
      setActionError("We couldn't update the follow status. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const showUsers = searchType === "all" || searchType === "users";
  const showPosts = searchType === "all" || searchType === "posts";
  const showHashtags = searchType === "all" || searchType === "hashtags";

  const users = showUsers ? results.users : [];
  const posts = showPosts ? results.posts : [];
  const hashtags = showHashtags ? results.hashtags : [];
  const totalResults = users.length + posts.length + hashtags.length;
  // The typed text is ahead of the debounced query: results on screen are for the previous query
  const pending = loading || (!!text.trim() && text.trim() !== searchText);

  return (
    <div className="page-wide">
      <PageHeader title="Search" subtitle="Find people, posts and hashtags" />

      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search people, posts, hashtags"
          aria-label="Search"
          autoFocus
          autoComplete="off"
          className="input pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            className="icon-btn absolute top-1/2 right-0.5 -translate-y-1/2"
            aria-label="Clear search"
            onClick={() => setText("")}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="tabs" role="tablist" aria-label="Result type">
          {TABS.map((tab) => (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={searchType === tab.type}
              onClick={() => setSearchType(tab.type)}
              className={`tab ${searchType === tab.type ? "tab-active" : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {searchText && !pending && !error && (
          <p className="text-sm text-muted" aria-live="polite">
            {totalResults} {totalResults === 1 ? "result" : "results"}
          </p>
        )}
      </div>

      <div className="mt-6 space-y-8">
        {actionError && (
          <p className="alert alert-error" role="alert">
            {actionError}
          </p>
        )}

        {!text.trim() ? (
          <EmptyState
            icon={SearchIcon}
            title="Search the network"
            description="Type a name, a word from a post or a hashtag to get started."
          />
        ) : pending ? (
          <Loader label="Searching" />
        ) : error ? (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        ) : totalResults === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No results found"
            description={`Nothing matches "${searchText}". Check the spelling or try a different filter.`}
            action={
              searchType !== "all" ? (
                <button type="button" className="btn btn-secondary" onClick={() => setSearchType("all")}>
                  Search everything
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            {users.length > 0 && (
              <section aria-labelledby="search-people-title">
                <h2 id="search-people-title" className="section-title mb-3">
                  People <span className="font-normal text-muted">{users.length}</span>
                </h2>
                <ul className="card divide-y divide-line overflow-hidden">
                  {users.map((person) => {
                    const fullName = `${person.name} ${person.surname}`;
                    const isMe = person.id === me.id;
                    const profilePath = isMe ? "/profile" : `/profile/${person.id}`;
                    const following = !!person.isYouFollowing;
                    const requested = !following && !!person.requested;
                    return (
                      <li key={person.id} className="list-row">
                        <Link to={profilePath} className="shrink-0" tabIndex={-1} aria-hidden="true">
                          <Avatar src={person.picture} name={fullName} />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={profilePath}
                            className="block truncate text-[15px] font-semibold text-ink hover:underline"
                          >
                            {fullName}
                          </Link>
                          <p className="truncate text-[13px] text-muted">
                            {isMe
                              ? "You"
                              : following && person.isFollowingYou
                                ? "You follow each other"
                                : person.isFollowingYou
                                  ? "Follows you"
                                  : following
                                    ? "Following"
                                    : "Member"}
                          </p>
                        </div>
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => handleFollow(person)}
                            disabled={busyId !== null}
                            title={following ? "Unfollow" : requested ? "Cancel follow request" : undefined}
                            className={`btn btn-sm shrink-0 ${following || requested ? "btn-secondary" : "btn-soft"}`}
                          >
                            {following ? (
                              <>
                                <Check className="h-4 w-4" aria-hidden="true" />
                                Following
                              </>
                            ) : requested ? (
                              <>
                                <Clock className="h-4 w-4" aria-hidden="true" />
                                Requested
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-4 w-4" aria-hidden="true" />
                                {person.isFollowingYou ? "Follow back" : "Follow"}
                              </>
                            )}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {posts.length > 0 && (
              <section aria-labelledby="search-posts-title">
                <h2 id="search-posts-title" className="section-title mb-3">
                  Posts <span className="font-normal text-muted">{posts.length}</span>
                </h2>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {posts.map((post) => {
                    const authorName = post.author ? `${post.author.name} ${post.author.surname}` : "";
                    return (
                      <li key={post.id}>
                        <Link
                          to={`/profile/comment/${post.id}`}
                          className="card flex h-full flex-col overflow-hidden transition-colors duration-150 hover:border-line-strong"
                        >
                          {post.picture && (
                            <img
                              src={mediaUrl(post.picture)}
                              alt={post.title || "Post picture"}
                              loading="lazy"
                              className="aspect-[4/3] w-full bg-subtle object-cover"
                            />
                          )}
                          <div className="flex flex-1 flex-col gap-3 p-4">
                            {post.author && (
                              <div className="flex min-w-0 items-center gap-2">
                                <Avatar src={post.author.picture} name={authorName} size="xs" />
                                <span className="truncate text-[13px] font-medium text-ink">{authorName}</span>
                              </div>
                            )}
                            <p
                              className={`text-[15px] break-words text-body ${post.picture ? "line-clamp-2" : "line-clamp-5"}`}
                            >
                              {post.title || "Untitled post"}
                            </p>
                            <div className="mt-auto flex items-center gap-4 text-[13px] text-muted">
                              <span className="inline-flex items-center gap-1">
                                <Heart className="h-4 w-4" aria-hidden="true" />
                                {post.likes?.length || 0}
                                <span className="sr-only">likes</span>
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                {post.comments?.length || 0}
                                <span className="sr-only">comments</span>
                              </span>
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {hashtags.length > 0 && (
              <section aria-labelledby="search-hashtags-title">
                <h2 id="search-hashtags-title" className="section-title mb-3">
                  Hashtags <span className="font-normal text-muted">{hashtags.length}</span>
                </h2>
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((hashtag) => {
                    const tag = hashtag.replace(/^#+/, "");
                    return (
                      <Link
                        key={hashtag}
                        to={`/profile/hashtag/${encodeURIComponent(tag)}`}
                        className="chip h-10 px-3.5"
                      >
                        <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                        {tag}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
