import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Check, Clock, Hash, Heart, MessageCircle, Search as SearchIcon, SearchX, UserPlus, X } from "lucide-react";
import { IContext, IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";
import { mediaUrl } from "../../lib/helpers/image";
import { useDebounce } from "../../lib/hooks/useDebounce";
import { Avatar, EmptyState, Loader, PageHeader } from "../../components/ui";
import { plainText } from "../../lib/mentions";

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

/** A person suggested on the empty search page */
type Suggestion = IUser & {
  followersCount?: number;
  postsCount?: number;
  mutualCount?: number;
  mutuals?: Pick<IUser, "id" | "name" | "surname" | "picture">[];
  followsYou?: boolean;
};

interface ExplorePost {
  id: number;
  title?: string | null;
  picture: string;
  author?: Pick<IUser, "id" | "name" | "surname" | "picture">;
  likesCount: number;
  commentsCount: number;
}

interface DiscoverData {
  people: Suggestion[];
  posts: ExplorePost[];
  hashtags: { tag: string; count: number }[];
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
  const [discover, setDiscover] = useState<DiscoverData | null>(null);
  const [discoverFailed, setDiscoverFailed] = useState(false);
  const [dismissed, setDismissed] = useState<number[]>([]);

  useEffect(() => {
    Axios.get<IResponse<Partial<DiscoverData>>>("/discover")
      .then((res) => {
        const payload = res.data.payload || {};
        setDiscover({
          people: Array.isArray(payload.people) ? payload.people : [],
          posts: Array.isArray(payload.posts) ? payload.posts : [],
          hashtags: Array.isArray(payload.hashtags) ? payload.hashtags : [],
        });
      })
      .catch(() => setDiscoverFailed(true));
  }, []);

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
      const update = <T extends IUser>(item: T): T =>
        item.id === target.id ? { ...item, isYouFollowing: nowFollowing, requested: nowRequested } : item;
      setResults((prev) => ({ ...prev, users: prev.users.map(update) }));
      setDiscover((prev) => (prev ? { ...prev, people: prev.people.map(update) } : prev));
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
          !discover ? (
            discoverFailed ? (
              <EmptyState
                icon={SearchIcon}
                title="Search the network"
                description="Type a name, a word from a post or a hashtag to get started."
              />
            ) : (
              <DiscoverSkeleton />
            )
          ) : (
            <Discover
              data={discover}
              hidden={dismissed}
              busyId={busyId}
              onFollow={handleFollow}
              onDismiss={(id) => setDismissed((list) => [...list, id])}
              onTag={(tag) => setText(`#${tag}`)}
            />
          )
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
                              {plainText(post.title) || "Untitled post"}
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

const DiscoverSkeleton = () => (
  <div className="space-y-8" role="status" aria-label="Loading suggestions">
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="card flex flex-col items-center gap-3 p-5">
          <div className="skeleton h-20 w-20 rounded-full" />
          <div className="skeleton h-3.5 w-24" />
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-9 w-full rounded-full" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-3 gap-2">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="skeleton aspect-square rounded-2xl" />
      ))}
    </div>
  </div>
);

interface DiscoverProps {
  data: DiscoverData;
  hidden: number[];
  busyId: number | null;
  onFollow: (person: IUser) => void;
  onDismiss: (id: number) => void;
  onTag: (tag: string) => void;
}

/** Shown before the first query: people you may know, popular hashtags and photos to explore. */
const Discover = ({ data, hidden, busyId, onFollow, onDismiss, onTag }: DiscoverProps) => {
  const people = data.people.filter((person) => !hidden.includes(person.id));
  const nothing = people.length === 0 && data.posts.length === 0 && data.hashtags.length === 0;

  if (nothing) {
    return (
      <EmptyState
        icon={SearchIcon}
        title="Search the network"
        description="Type a name, a word from a post or a hashtag to get started."
      />
    );
  }

  return (
    <>
      {people.length > 0 && (
        <section aria-labelledby="discover-people-title">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <div>
              <p className="eyebrow">Suggested for you</p>
              <h2 id="discover-people-title" className="section-title mt-1">
                People you may know
              </h2>
            </div>
            <p className="hidden text-[13px] text-muted sm:block">Do you know them? Follow to see their posts.</p>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {people.map((person) => {
              const fullName = `${person.name} ${person.surname}`.trim();
              const following = !!person.isYouFollowing;
              const requested = !following && !!person.requested;
              const mutuals = person.mutuals ?? [];
              const mutualCount = person.mutualCount ?? 0;
              const reason =
                mutualCount > 0 && mutuals[0]
                  ? `${mutuals[0].name}${mutualCount > 1 ? ` + ${mutualCount - 1}` : ""} follow${mutualCount > 1 ? "" : "s"}`
                  : person.followsYou || person.isFollowingYou
                    ? "Follows you"
                    : person.followersCount
                      ? `${person.followersCount} ${person.followersCount === 1 ? "follower" : "followers"}`
                      : "New here";
              return (
                <li key={person.id} className="card relative flex flex-col items-center px-4 pt-6 pb-4 text-center">
                  <button
                    type="button"
                    className="icon-btn absolute top-1.5 right-1.5 text-faint"
                    aria-label={`Hide ${fullName}`}
                    title="Not interested"
                    onClick={() => onDismiss(person.id)}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link to={`/profile/${person.id}`} className="story-ring rounded-full p-[2px]" aria-label={fullName}>
                    <span className="block rounded-full bg-surface p-[3px]">
                      <Avatar src={person.picture} name={fullName} size="xl" className="h-20 w-20 ring-0" />
                    </span>
                  </Link>
                  <Link
                    to={`/profile/${person.id}`}
                    className="mt-3 block max-w-full truncate text-[15px] font-semibold text-ink hover:underline"
                  >
                    {fullName}
                  </Link>
                  <div className="mt-1.5 flex min-h-6 w-full min-w-0 items-center justify-center gap-2">
                    {mutuals.length > 0 && (
                      <span className="flex shrink-0 -space-x-2">
                        {mutuals.slice(0, 2).map((mutual) => (
                          <Avatar
                            key={mutual.id}
                            src={mutual.picture}
                            name={mutual.name}
                            size="xs"
                            className="h-5 w-5 ring-2 ring-surface"
                          />
                        ))}
                      </span>
                    )}
                    <span className="min-w-0 truncate text-[13px] text-muted" title={reason}>
                      {reason}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFollow(person)}
                    disabled={busyId !== null}
                    className={`btn btn-sm mt-4 w-full ${following || requested ? "btn-secondary" : "btn-primary"}`}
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
                        {person.followsYou || person.isFollowingYou ? "Follow back" : "Follow"}
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {data.hashtags.length > 0 && (
        <section aria-labelledby="discover-tags-title">
          <h2 id="discover-tags-title" className="section-title mb-3">
            Popular right now
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.hashtags.map(({ tag, count }) => {
              const name = tag.replace(/^#+/, "");
              return (
                <button key={tag} type="button" className="chip h-10 cursor-pointer px-3.5" onClick={() => onTag(name)}>
                  <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                  {name}
                  <span className="text-xs text-muted tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {data.posts.length > 0 && (
        <section aria-labelledby="discover-explore-title">
          <h2 id="discover-explore-title" className="section-title mb-3">
            Explore
          </h2>
          <ul className="grid grid-flow-dense grid-cols-3 gap-2 sm:gap-3">
            {data.posts.map((post, index) => {
              const authorName = post.author ? `${post.author.name} ${post.author.surname}`.trim() : "";
              // Every sixth photo is a large tile, alternating sides, like an explore mosaic
              const large = index % 6 === 0;
              return (
                <li key={post.id} className={large ? "col-span-2 row-span-2" : ""}>
                  <Link
                    to={`/profile/comment/${post.id}`}
                    className="group relative block aspect-square overflow-hidden rounded-2xl border border-line bg-subtle"
                    aria-label={`Post by ${authorName}: ${post.title || "photo"}`}
                  >
                    <img
                      src={mediaUrl(post.picture)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span
                      className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                      aria-hidden="true"
                    >
                      <span className="flex items-center gap-2">
                        <Avatar src={post.author?.picture} name={authorName} size="xs" />
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-white">{authorName}</span>
                      </span>
                      <span className="mt-1.5 flex items-center gap-4 text-[13px] font-medium text-white">
                        <span className="inline-flex items-center gap-1">
                          <Heart className="h-4 w-4 fill-white" />
                          {post.likesCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="h-4 w-4 fill-white" />
                          {post.commentsCount}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
};
