import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, Post } from "../../types";
import { useNavigate } from "react-router-dom";
import { Image } from "../../lib/helpers/image";
import { Heart, MessageCircle, Share2, MoreVertical, Calendar, User, Edit, Trash2, Repeat2 } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { IContext } from "../../types";

export const Feed = () => {
  const { user } = useOutletContext<IContext>();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    fetchFeed();
  }, []);

  const fetchFeed = () => {
    setLoading(true);
    Axios.get<IResponse<Post[]>>("/feed")
      .then((res) => {
        setPosts(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching feed:", err);
        setLoading(false);
      });
  };

  const handleLike = (postId: number) => {
    Axios.post(`/posts/react/${postId}`)
      .then(() => {
        fetchFeed();
      })
      .catch((err) => console.error("Error liking post:", err));
  };

  const handleRepost = (postId: number) => {
    Axios.post(`/posts/repost/${postId}`)
      .then(() => {
        fetchFeed();
      })
      .catch((err) => console.error("Error reposting:", err));
  };

  const handlePostClick = (postId: number) => {
    navigate(`/profile/comment/${postId}`);
  };

  const handleEdit = (post: Post) => {
    setEditingPost(post);
    setEditText(post.title);
  };

  const handleSaveEdit = () => {
    if (!editingPost) return;
    
    Axios.patch(`/posts/${editingPost.id}`, { title: editText })
      .then(() => {
        setEditingPost(null);
        setEditText("");
        fetchFeed();
      })
      .catch((err) => {
        console.error("Error updating post:", err);
        alert("Failed to update post");
      });
  };

  const handleDelete = (postId: number) => {
    if (!confirm("Are you sure you want to delete this post?")) return;
    
    Axios.delete(`/posts/${postId}`)
      .then(() => {
        fetchFeed();
      })
      .catch((err) => {
        console.error("Error deleting post:", err);
        alert("Failed to delete post");
      });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading feed...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 page-container relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="content-container space-block z-10 relative">
        <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-lg text-center">
          News Feed
        </h1>
        <p className="text-gray-400 text-center mt-4">Latest posts from people you follow</p>
      </div>

      {/* Posts */}
      <div className="content-container space-y-8 z-10 relative">
        {posts.length === 0 ? (
          <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <User className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No posts yet</h2>
            <p className="text-gray-400">Start following people to see their posts in your feed!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              className="bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-xl shadow-gray-900/50 border border-gray-700/50 overflow-hidden hover:shadow-purple-500/30 transition-all duration-300"
            >
              {/* Post Header */}
              <div className="p-6 flex items-center justify-between border-b border-gray-700/50">
                <div className="flex items-center gap-3">
                  <Image
                    src={post.author?.picture}
                    className="w-12 h-12 rounded-full object-cover border-2 border-purple-500/50"
                    alt={post.author?.name || "User"}
                  />
                  <div>
                    <h3 className="font-bold text-white">
                      {post.author?.name} {post.author?.surname}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {user && post.userId === user.id && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(post);
                        }}
                        className="p-2 rounded-lg bg-blue-500/80 backdrop-blur-sm hover:bg-blue-600 transition-colors"
                      >
                        <Edit className="w-4 h-4 text-white" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(post.id);
                        }}
                        className="p-2 rounded-lg bg-red-500/80 backdrop-blur-sm hover:bg-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4 text-white" />
                      </button>
                    </>
                  )}
                  <button className="p-2 rounded-lg hover:bg-gray-700/50 transition-colors">
                    <MoreVertical className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
              </div>

              {/* Post Image */}
              {post.picture && (
                <div
                  className="cursor-pointer relative group"
                  onClick={() => handlePostClick(post.id)}
                >
                  <img
                    src={import.meta.env.VITE_BASE + post.picture}
                    alt={post.title}
                    className="w-full h-auto object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300"></div>
                </div>
              )}

              {/* Post Content */}
              <div className="p-6">
                <p className="text-white mb-4 whitespace-pre-wrap">{post.title}</p>

                {/* Hashtags */}
                {post.hashtags && post.hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {post.hashtags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white rounded-full text-xs font-semibold cursor-pointer hover:scale-110 transition-transform"
                        onClick={() => navigate(`/profile/hashtag/${tag.replace('#', '')}`)}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-6 pt-6 border-t border-gray-700/50">
                  <button
                    onClick={() => handleLike(post.id)}
                    className="flex items-center gap-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Heart
                      className={`w-6 h-6 ${
                        post.isLiked ? "fill-red-500 text-red-500" : ""
                      }`}
                    />
                    <span className="font-semibold">{post.likes?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => handlePostClick(post.id)}
                    className="flex items-center gap-2 text-gray-400 hover:text-blue-400 transition-colors"
                  >
                    <MessageCircle className="w-6 h-6" />
                    <span className="font-semibold">{post.comments?.length || 0}</span>
                  </button>
                  <button
                    onClick={() => handleRepost(post.id)}
                    className={`flex items-center gap-2 transition-colors ${
                      post.isReposted
                        ? "text-green-500 hover:text-green-400"
                        : "text-gray-400 hover:text-green-400"
                    }`}
                  >
                    <Repeat2
                      className={`w-6 h-6 ${
                        post.isReposted ? "fill-green-500" : ""
                      }`}
                    />
                    <span className="font-semibold">{post.repostsCount || 0}</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-3xl p-8 max-w-md w-full border border-gray-700/50 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Edit Post
            </h2>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-700/80 border border-gray-600/50 text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-purple-500/50 transition-all duration-300 mb-4 resize-none"
              rows={4}
              placeholder="Edit your post..."
            />
            <div className="flex gap-3">
              <button
                onClick={handleSaveEdit}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 transition-all duration-300"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setEditingPost(null);
                  setEditText("");
                }}
                className="flex-1 py-3 rounded-xl bg-gray-700 text-gray-300 font-semibold hover:bg-gray-600 transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

