import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, Post } from "../../types";
import { useNavigate } from "react-router-dom";
import { Image } from "../../lib/helpers/image";
import { TrendingUp, Hash, Heart, MessageCircle, Repeat2, Calendar, Flame } from "lucide-react";

interface TrendingData {
  posts: Post[];
  hashtags: string[];
}

export const Trending = () => {
  const navigate = useNavigate();
  const [trending, setTrending] = useState<TrendingData>({ posts: [], hashtags: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrending();
  }, []);

  const fetchTrending = () => {
    setLoading(true);
    Axios.get<IResponse<TrendingData>>("/trending")
      .then((res) => {
        setTrending(res.data.payload || { posts: [], hashtags: [] });
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching trending:", err);
        setLoading(false);
      });
  };

  const handlePostClick = (postId: number) => {
    navigate(`/profile/comment/${postId}`);
  };

  const handleHashtagClick = (hashtag: string) => {
    navigate(`/profile/hashtag/${hashtag.replace('#', '')}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading trends...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 page-container relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-yellow-500/20 to-orange-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="content-container-wide space-block z-10 relative">
        <div className="flex items-center gap-4 mb-4">
          <div className="p-4 bg-gradient-to-r from-orange-500/20 to-red-500/20 rounded-2xl">
            <Flame className="w-10 h-10 text-orange-400" />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-orange-400 via-red-400 to-pink-400 bg-clip-text text-transparent">
              Trending Now
            </h1>
            <p className="text-gray-400 mt-1">What's hot right now</p>
          </div>
        </div>
      </div>

      <div className="content-container-wide grid grid-cols-1 lg:grid-cols-3 gap-8 z-10 relative">
        {/* Trending Hashtags */}
        <div className="lg:col-span-1">
          <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-6 border border-gray-700/50 shadow-xl sticky top-8">
            <div className="flex items-center gap-3 mb-6">
              <Hash className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-white">Trending Hashtags</h2>
            </div>
            {trending.hashtags.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No trending hashtags yet</p>
            ) : (
              <div className="space-y-4">
                {trending.hashtags.map((hashtag, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleHashtagClick(hashtag)}
                    className="w-full p-4 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-xl hover:from-blue-500/30 hover:via-purple-500/30 hover:to-pink-500/30 transition-all duration-300 text-left group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-white font-semibold group-hover:scale-110 transition-transform">
                        {hashtag}
                      </span>
                      <span className="text-orange-400 font-bold text-lg">#{idx + 1}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Trending Posts */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-6 h-6 text-orange-400" />
            <h2 className="text-xl font-bold text-white">Trending Posts</h2>
          </div>
          {trending.posts.length === 0 ? (
            <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
              <TrendingUp className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-300 mb-2">No trending posts</h2>
              <p className="text-gray-400">Check back later for trending content!</p>
            </div>
          ) : (
            <div className="space-y-8">
              {trending.posts.map((post, idx) => (
                <div
                  key={post.id}
                  onClick={() => handlePostClick(post.id)}
                  className="bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xl border border-gray-700/50 overflow-hidden hover:shadow-orange-500/30 transition-all duration-300 cursor-pointer group"
                >
                  <div className="flex items-start gap-4 p-6">
                    {/* Rank Badge */}
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-lg">
                        {idx + 1}
                      </div>
                    </div>

                    {/* Post Image */}
                    {post.picture && (
                      <div className="flex-shrink-0">
                        <img
                          src={import.meta.env.VITE_BASE + post.picture}
                          alt={post.title}
                          className="w-24 h-24 rounded-xl object-cover border-2 border-gray-700/50 group-hover:border-orange-500/50 transition-colors"
                        />
                      </div>
                    )}

                    {/* Post Content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-semibold mb-2 line-clamp-2">{post.title}</p>
                      
                      {/* Engagement Stats */}
                      <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
                        <div className="flex items-center gap-1">
                          <Heart className="w-4 h-4 text-red-400" />
                          <span>{post.likes?.length || 0}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4 text-blue-400" />
                          <span>{post.comments?.length || 0}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Repeat2 className="w-4 h-4 text-green-400" />
                          <span>{post.repostsCount || 0}</span>
                        </div>
                      </div>

                      {/* Date */}
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Trending Badge */}
                    <div className="flex-shrink-0">
                      <div className="p-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 rounded-lg">
                        <Flame className="w-5 h-5 text-orange-400" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

