import { type MouseEvent, useEffect, useState } from "react";
import { IResponse, IUser, Post } from "../../types";
import { Axios } from "../../lib/api";
import { Image } from "../../lib/helpers/image";
import { useNavigate } from "react-router-dom";
import { useDebounce } from "../../lib/hooks/useDebounce";
import { Search as SearchIcon, Users, FileText, Hash, Filter } from "lucide-react";

type SearchType = 'all' | 'users' | 'posts' | 'hashtags';

interface SearchResults {
  users: IUser[];
  posts: Post[];
  hashtags: string[];
}

export const Search = () => {
  const myId = Number(localStorage.getItem("myId") || "0");

  const [text, setText] = useState("");
  const searchText = useDebounce(text, 500);
  const [searchType, setSearchType] = useState<SearchType>('all');
  const [results, setResults] = useState<SearchResults>({
    users: [],
    posts: [],
    hashtags: []
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchText) {
      return setResults({ users: [], posts: [], hashtags: [] });
    }
    
    setLoading(true);
    const typeParam = searchType === 'all' ? '' : `?type=${searchType}`;
    const encodedSearchText = encodeURIComponent(searchText);
    
    Axios
      .get<IResponse<SearchResults>>(`/search-all/${encodedSearchText}${typeParam}`)
      .then((res) => {
        setResults(res.data.payload || { users: [], posts: [], hashtags: [] });
        setLoading(false);
      })
      .catch(() => {
        setResults({ users: [], posts: [], hashtags: [] });
        setLoading(false);
      });
  }, [searchText, searchType]);

  const handleCardClick = (userId: number) => {
    if (userId === myId) {
      navigate("/profile");
    } else {
      navigate(`/profile/${userId}`);
    }
  };

  const handleHashtagClick = (hashtag: string) => {
    navigate(`/profile/hashtag/${hashtag.replace('#', '')}`);
  };

  const handlePostClick = (postId: number) => {
    navigate(`/profile/comment/${postId}`);
  };

  const handleFollow = (event: MouseEvent<HTMLButtonElement>, user: IUser) => {
    event.stopPropagation();

    if (user.isYouFollowing || user.requested) {
      return;
    }

    Axios.post<IResponse>(`/account/follow/${user.id}`).then((res) => {
      setResults((prev) => ({
        ...prev,
        users: prev.users.map((item) =>
          item.id === user.id
            ? {
                ...item,
                isYouFollowing: res.data.message === "following",
                requested: res.data.message === "requested"
              }
            : item
        )
      }));
    });
  };

  const totalResults = results.users.length + results.posts.length + results.hashtags.length;

  return (
    <div className="min-h-screen bg-gray-900 relative overflow-hidden page-container">
      {/* Decorative Background Elements - Dark Theme */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-gradient-to-br from-purple-500/10 to-blue-500/10 rounded-full blur-3xl animate-pulse delay-500"></div>

      {/* Header */}
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-10 drop-shadow-lg text-center animate-fade-in z-10 relative space-block">
        Find Your Friends
      </h1>

      {/* Search Input - Neomorphic */}
      <div className="flex justify-center mb-8 max-w-2xl mx-auto relative z-10">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search users, posts, hashtags..."
          className="w-full p-4 pr-12 rounded-full bg-gray-800/90 backdrop-blur-xl text-white placeholder-gray-400 border border-gray-700/50 focus:outline-none focus:ring-4 focus:ring-purple-500/50 shadow-lg shadow-gray-900/50 transition-all duration-300 ease-in-out"
        />
        <SearchIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-purple-400 w-6 h-6 animate-pulse" />
      </div>

      {/* Filter Tabs */}
      <div className="flex justify-center mb-10 gap-3 z-10 relative">
        <button
          onClick={() => setSearchType('all')}
          className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
            searchType === 'all'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-purple-500/50'
              : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80'
          }`}
        >
          <Filter className="w-4 h-4" />
          All
        </button>
        <button
          onClick={() => setSearchType('users')}
          className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
            searchType === 'users'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-purple-500/50'
              : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80'
          }`}
        >
          <Users className="w-4 h-4" />
          Users
        </button>
        <button
          onClick={() => setSearchType('posts')}
          className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
            searchType === 'posts'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-purple-500/50'
              : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80'
          }`}
        >
          <FileText className="w-4 h-4" />
          Posts
        </button>
        <button
          onClick={() => setSearchType('hashtags')}
          className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 ${
            searchType === 'hashtags'
              ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-purple-500/50'
              : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80'
          }`}
        >
          <Hash className="w-4 h-4" />
          Hashtags
        </button>
      </div>

      {/* Results Count */}
      {searchText && (
        <p className="text-center text-gray-300 mb-8 font-semibold text-lg z-10 relative">
          {loading ? (
            <span className="animate-pulse">Searching...</span>
          ) : (
            <>
              {totalResults} result{totalResults !== 1 ? "s" : ""} found
              {searchType === 'all' && (
                <span className="text-gray-500 text-sm ml-2">
                  ({results.users.length} users, {results.posts.length} posts, {results.hashtags.length} hashtags)
                </span>
              )}
            </>
          )}
        </p>
      )}

      {/* Results */}
      <div className="content-container-wide z-10 relative space-y-12">
        {/* Users Section */}
        {(searchType === 'all' || searchType === 'users') && results.users.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              Users ({results.users.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {results.users.map((user) => (
          <div
            key={user.id}
            onClick={() => handleCardClick(user.id)}
            className="relative group cursor-pointer bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-xl shadow-gray-900/50 border border-gray-700/50 hover:shadow-2xl hover:shadow-purple-500/30 transform hover:-translate-y-1 hover:scale-105 transition-all duration-500 ease-in-out overflow-hidden"
          >
            {/* Gradient Border on Hover */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl"></div>

            {/* Card Content */}
            <div className="relative z-10 p-6 flex flex-col items-center">
              <Image
                src={user.picture}
                className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-gray-700 shadow-md mb-4 transition-transform duration-300 group-hover:scale-110"
                alt={`${user.name} ${user.surname}`}
              />
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 mb-3 text-center">
                {user.name} {user.surname}
              </h2>
              <button
                onClick={(event) => handleFollow(event, user)}
                disabled={user.isYouFollowing || user.requested}
                className={`mb-4 px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                  user.isYouFollowing
                    ? "bg-gray-700 text-gray-300 cursor-default"
                    : user.requested
                      ? "bg-yellow-500/80 text-white cursor-default"
                      : "bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:scale-105 hover:shadow-lg hover:shadow-purple-500/40"
                }`}
              >
                {user.isYouFollowing ? "Following" : user.requested ? "Requested" : "Follow"}
              </button>

              {/* Badges */}
              <div className="flex gap-2 mb-4 flex-wrap justify-center">
                <span className="bg-gradient-to-r from-purple-500/80 to-pink-500/80 text-white px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm transition-all duration-300 group-hover:scale-110">
                  Friend
                </span>
                <span className="bg-gradient-to-r from-green-500/80 to-emerald-500/80 text-white px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm transition-all duration-300 group-hover:scale-110 delay-100">
                  Online
                </span>
                <span className="bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm transition-all duration-300 group-hover:scale-110 delay-200">
                  Active
                </span>
              </div>

              {/* Optional Overlay Info */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl flex items-center justify-center text-white text-center p-4 pointer-events-none">
                <p className="text-sm font-semibold">
                  View <span className="font-bold bg-gradient-to-r from-blue-400 to-pink-400 bg-clip-text text-transparent">{user.name}'s</span> profile
                </p>
              </div>
            </div>
          </div>
        ))}
            </div>
          </div>
        )}

        {/* Posts Section */}
        {(searchType === 'all' || searchType === 'posts') && results.posts.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <FileText className="w-5 h-5 text-purple-400" />
              Posts ({results.posts.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {results.posts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => handlePostClick(post.id)}
                  className="relative group cursor-pointer bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-xl shadow-gray-900/50 border border-gray-700/50 hover:shadow-2xl hover:shadow-purple-500/30 transform hover:-translate-y-1 hover:scale-105 transition-all duration-500 ease-in-out overflow-hidden"
                >
                  {post.picture && (
                    <img
                      src={import.meta.env.VITE_BASE + post.picture}
                      alt={post.title}
                      className="w-full h-48 object-cover transform group-hover:scale-110 transition-transform duration-500"
                    />
                  )}
                  <div className="p-4">
                    <p className="text-white font-medium line-clamp-2 mb-2">{post.title}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span>{post.likes?.length || 0} likes</span>
                      <span>{post.comments?.length || 0} comments</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hashtags Section */}
        {(searchType === 'all' || searchType === 'hashtags') && results.hashtags.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Hash className="w-5 h-5 text-pink-400" />
              Hashtags ({results.hashtags.length})
            </h2>
            <div className="flex flex-wrap gap-4">
              {results.hashtags.map((hashtag, idx) => (
                <button
                  key={idx}
                  onClick={() => handleHashtagClick(hashtag)}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500/80 via-purple-500/80 to-pink-500/80 text-white rounded-full text-sm font-semibold hover:scale-110 transition-transform duration-300 backdrop-blur-sm"
                >
                  {hashtag}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* No Results */}
        {searchText && totalResults === 0 && !loading && (
          <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <SearchIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No results found</h2>
            <p className="text-gray-400">Try a different search term or filter.</p>
          </div>
        )}
      </div>

      {/* Footer Decorative Gradient */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-gray-900 to-transparent pointer-events-none"></div>
    </div>
  );
};