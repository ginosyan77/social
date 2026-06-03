import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Axios } from "../../lib/api";
import { Post } from "../../types";
import { useForm } from "react-hook-form";
import { Image } from "../../lib/helpers/image";
import { Heart, MessageCircle, Sparkles, Rocket } from "lucide-react";

export const Comment = () => {
  const { id } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const { handleSubmit, register, reset } = useForm<{ comment: string }>();
  const [visibleComment, setVisibleComment] = useState(false);

  useEffect(() => {
    Axios.get(`/posts/${id}`).then((res) => {
      const data = res.data.payload;
      setPost(data);
    });
  }, [id]);

  const handleComment = (data: { comment: string }) => {
    if (!id) return;

    Axios.post(`/posts/comment/${id}`, { text: data.comment }).then(() => {
      reset();
      Axios.get(`/posts/${id}`).then((res) => {
        const data = res.data.payload;
        setPost(data);
      });
    });
  };

  const handleLike = (postId: number) => {
    const previousLikeState = isLiked;
    setIsLiked(!previousLikeState);

    setPost((prevPost) => {
      if (!prevPost) return null;
      const currentLikesLength = prevPost.likes?.length || 0;
      const newLikesLength = previousLikeState
        ? currentLikesLength - 1
        : currentLikesLength + 1;
      const mockLikesArray = Array(newLikesLength > 0 ? newLikesLength : 0).fill({});
      return {
        ...prevPost,
        likes: mockLikesArray as Post["likes"],
      };
    });

    Axios.post(`/posts/react/${postId}`).catch(() => {
      setIsLiked(previousLikeState);
      setPost((prevPost) => {
        if (!prevPost) return null;
        const revertedLikesLength = previousLikeState
          ? (prevPost.likes?.length || 1) - 1
          : (prevPost.likes?.length || 0) + 1;
        const revertedMockLikesArray = Array(revertedLikesLength > 0 ? revertedLikesLength : 0).fill({});
        return {
          ...prevPost,
          likes: revertedMockLikesArray as Post["likes"],
        };
      });
    });
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6 sm:p-10 relative overflow-hidden">
      {/* Background blobs - Dark Theme */}
      <div className="absolute top-0 left-0 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {post ? (
        <form
          onSubmit={handleSubmit(handleComment)}
          className="relative w-full max-w-xl p-6 sm:p-10 rounded-3xl border border-gray-700/50 bg-gray-800/90 backdrop-blur-xl shadow-2xl shadow-gray-900/50 z-10 transition-all duration-500 hover:shadow-purple-500/30"
        >
          {/* Title */}
          <h2 className="text-center text-3xl sm:text-4xl font-extrabold mb-8 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-tight flex items-center justify-center gap-3">
            <Sparkles className="w-8 h-8 text-purple-400" />
            Post Details
            <Sparkles className="w-8 h-8 text-purple-400" />
          </h2>

          {/* Image */}
          <div className="overflow-hidden rounded-xl shadow-lg shadow-purple-900/40 relative transform hover:scale-[1.01] transition-transform duration-300">
            <Image
              src={post.picture}
              className="w-full h-64 sm:h-80 object-cover"
            />
            <div className="absolute inset-0 bg-black/30 transition-opacity duration-300 hover:opacity-0"></div>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-5 py-5 text-white">
              <p className="text-xl font-bold tracking-wider">{post.title}</p>
            </div>
          </div>

          {/* Like & Comment row */}
          <div className="flex justify-between text-gray-300 font-medium mt-6 text-base sm:text-lg">
            {/* Like */}
            <button
              type="button"
              onClick={() => handleLike(post.id)}
              className="flex items-center space-x-2 p-2 rounded-full transition-all duration-200 transform hover:scale-[1.05] active:scale-[0.95] group"
              aria-label="Like Post"
            >
              <Heart
                className={`w-6 h-6 transition-all duration-300 ${
                  isLiked
                    ? "text-red-500 fill-red-500 transform scale-110"
                    : "text-gray-300 group-hover:text-red-400 group-hover:fill-red-400"
                }`}
              />
              <span className="text-white font-bold transition-colors duration-300 group-hover:text-red-300">
                {post.likes?.length || 0} Likes
              </span>
            </button>

            {/* Comment count */}
            <div
              onClick={() => setVisibleComment(!visibleComment)}
              className="flex items-center space-x-2 p-2 rounded-full cursor-pointer hover:text-blue-400 transition-colors duration-300"
            >
              <MessageCircle className="w-6 h-6 text-blue-400" />
              <p>{post.comments?.length || 0} Comments</p>
            </div>
          </div>

          {/* Comment input */}
          <div className="mt-8 flex gap-3">
            <input
              type="text"
              placeholder="Add a comment..."
              {...register("comment", { required: true })}
              className="flex-1 px-5 py-3 rounded-xl border border-gray-600/50 bg-gray-700/80 text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-purple-500/50 transition-all duration-300"
            />
            <button
              type="submit"
              className="px-5 py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 transition-all duration-300 transform hover:scale-[1.03] active:scale-[0.98]"
            >
              Post
            </button>
          </div>

          {/* Comment list */}
          {visibleComment && (
            <div className="mt-8 space-y-4 bg-gray-700/40 rounded-xl p-4 border border-gray-600/30">
              {post.comments && post.comments.length > 0 ? (
                post.comments.map((comment, index) => (
                  <div
                    key={index}
                    className="p-3 bg-gray-800/80 rounded-lg border border-gray-600/30 hover:border-purple-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20"
                  >
                    <div className="flex items-start gap-3">
                      {comment && (
                        <Image
                          src={comment.user.picture}
                          alt={comment.user.name}
                          className="w-10 h-10 rounded-full object-cover border border-purple-400/50"
                        />
                      )}
                      <div>
                        <p className="font-semibold text-purple-300">
                          {comment.user?.name || "Unknown Traveler"}
                        </p>
                        <p className="text-gray-300 mt-1 text-sm leading-relaxed">
                          {comment.content}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center gap-2 text-gray-400 text-center italic">
                  <Rocket className="w-8 h-8" />
                  <p>No comments yet — be the first to leave one!</p>
                </div>
              )}
            </div>
          )}
        </form>
      ) : (
        <div className="flex flex-col items-center justify-center p-10 bg-gray-800/70 rounded-xl shadow-2xl shadow-purple-900/50">
          <svg
            className="animate-spin h-8 w-8 text-white mb-3"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-xl font-semibold text-white tracking-wide mt-2">
            Warping in post data...
          </p>
        </div>
      )}
    </div>
  );
};
