import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Axios } from "../../lib/api";
import { IResponse, Post } from "../../types";
import { Image } from "../../lib/helpers/image";
import { Heart, MessageCircle, Calendar, Hash, ArrowLeft } from "lucide-react";

export const Hashtag = () => {
  const { hash } = useParams();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (hash) {
      fetchHashtagPosts();
    }
  }, [hash]);

  const fetchHashtagPosts = () => {
    setLoading(true);
    Axios.get<IResponse<Post[]>>(`/hashtag/${hash}`)
      .then((res) => {
        setPosts(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching hashtag posts:", err);
        setLoading(false);
      });
  };

  const handlePostClick = (postId: number) => {
    navigate(`/profile/comment/${postId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading posts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-8 px-4 sm:px-8 relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="max-w-4xl mx-auto mb-8 z-10 relative">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl">
            <Hash className="w-8 h-8 text-purple-400" />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              #{hash}
            </h1>
            <p className="text-gray-400 mt-1">{posts.length} posts</p>
          </div>
        </div>
      </div>

      {/* Posts Grid */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 z-10 relative">
        {posts.length === 0 ? (
          <div className="col-span-full bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <Hash className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No posts found</h2>
            <p className="text-gray-400">No posts with this hashtag yet.</p>
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              onClick={() => handlePostClick(post.id)}
              className="bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xl shadow-gray-900/50 border border-gray-700/50 overflow-hidden hover:shadow-purple-500/30 transition-all duration-300 cursor-pointer group"
            >
              {post.picture && (
                <div className="relative">
                  <img
                    src={import.meta.env.VITE_BASE + post.picture}
                    alt={post.title}
                    className="w-full h-64 object-cover transform group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                    <p className="text-white font-semibold text-sm line-clamp-2">{post.title}</p>
                  </div>
                </div>
              )}
              {!post.picture && (
                <div className="p-6">
                  <p className="text-white font-medium line-clamp-3">{post.title}</p>
                </div>
              )}
              <div className="p-4 border-t border-gray-700/50">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      <span>{post.likes?.length || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      <span>{post.comments?.length || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

