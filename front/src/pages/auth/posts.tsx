import { useEffect, useRef, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, Post, Title } from "../../types";
import { SubmitHandler, useForm } from "react-hook-form";
import { Link, useOutletContext } from "react-router-dom";
import { Sparkles, Camera, X, Rocket, Image as ImageIcon, Edit, Trash2 } from "lucide-react";
import { IContext } from "../../types";

export const Posts = () => {
  const { user } = useOutletContext<IContext>();
  const picInput = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editText, setEditText] = useState("");

  const { handleSubmit, register, reset } = useForm<Title>();

  const handlePreview = () => {
    if (picInput.current?.files) {
      const file = picInput.current.files[0];
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleUpload: SubmitHandler<Title> = (data) => {
    if (picInput.current?.files) {
      const file = picInput.current.files[0];
      const form = new FormData();
      form.append("photo", file);
      form.append("content", data.title);

      Axios.post<IResponse<string>>("/posts", form)
        .then(() => {
          setPreview("");
          reset();
          picInput.current!.value = "";
          fetchPosts();
        })
        .catch((err) => console.error(err));
    }
  };

  const fetchPosts = () => {
    Axios.get<IResponse<Post[]>>("/posts")
      .then((res) => setPosts(res.data.payload))
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    fetchPosts();
  }, []);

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
        fetchPosts();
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
        fetchPosts();
      })
      .catch((err) => {
        console.error("Error deleting post:", err);
        alert("Failed to delete post");
      });
  };

  return (
    <div className="min-h-screen bg-gray-900 page-container transition-colors duration-500 relative overflow-hidden">
      {/* Decorative Background Elements - Dark Theme */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-gradient-to-br from-purple-500/15 to-blue-500/15 rounded-full blur-3xl animate-pulse delay-500"></div>

      <div className="content-container-wide space-section">
        {/* Header */}
        <div className="flex flex-col items-center space-y-4 animate-fade-in z-10 relative space-block">
          <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
            Upload Your Posts
          </h1>
          <p className="text-gray-300 text-center font-medium">
            Share your moments with beautiful images
          </p>
        </div>

        {/* Form - Neomorphic */}
        <form
          onSubmit={handleSubmit(handleUpload)}
          className="bg-gray-800/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl shadow-gray-900/50 border border-gray-700/50 space-y-6 animate-slide-up z-10 relative space-block"
        >
          <h3 className="text-2xl font-bold text-center flex items-center justify-center gap-3 text-white">
            <Sparkles className="w-6 h-6 text-purple-400" />
            Upload Picture Posts
          </h3>

          <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0">
            <button
              type="button"
              onClick={() => picInput.current?.click()}
              className="group bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 transform hover:-translate-y-1 font-semibold"
            >
              Choose a Pic
            </button>

            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={picInput}
              onChange={handlePreview}
            />

            <input
              type="text"
              placeholder="Write a caption..."
              {...register("title")}
              className="flex-1 bg-gray-700/80 border border-gray-600/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-4 focus:ring-purple-500/50 text-white placeholder-gray-400 transition-all duration-300"
            />
          </div>

          {preview && (
            <div className="mt-6 flex flex-col items-center space-y-4 animate-slide-up delay-100">
              <p className="text-gray-300 font-semibold">Preview</p>
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl blur-lg opacity-50 group-hover:opacity-70 transition-opacity"></div>
                <img
                  src={preview}
                  alt="Preview"
                  className="relative w-64 h-64 object-cover rounded-2xl border-4 border-transparent bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-border shadow-xl transform group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl flex items-center justify-center text-white text-sm font-semibold">
                  Looks great! Ready to upload?
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 transform hover:-translate-y-1 font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <Rocket className="w-4 h-4" />
                    Upload
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreview("");
                    picInput.current!.value = "";
                  }}
                  className="bg-gradient-to-r from-red-500 to-rose-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-red-500/50 transition-all duration-300 transform hover:-translate-y-1 font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <X className="w-4 h-4" />
                    Cancel
                  </span>
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Posts Grid - Neomorphic */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 z-10 relative">
          {posts.map((item) => (
            <div
              key={item.id}
              className="relative group cursor-pointer bg-gray-800/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-gray-900/50 border border-gray-700/50 hover:shadow-2xl hover:shadow-purple-500/30 transform hover:-translate-y-2 hover:scale-105 transition-all duration-500 overflow-hidden"
            >
              {/* Gradient Border on Hover */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl"></div>

              {/* Edit/Delete buttons (only for own posts) */}
              {user && item.userId === user.id && (
                <div className="absolute top-4 right-4 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(item);
                    }}
                    className="p-2 bg-blue-500/80 backdrop-blur-sm rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    <Edit className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(item.id);
                    }}
                    className="p-2 bg-red-500/80 backdrop-blur-sm rounded-lg hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}

              <img
                src={import.meta.env.VITE_BASE + item.picture}
                alt={item.title}
                className="relative w-full h-64 object-cover transform group-hover:scale-110 transition-transform duration-500"
              />

              {/* Overlay Info */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl flex items-end p-6">
                <div className="w-full">
                  <h3 className="text-xl font-bold text-white mb-2 drop-shadow-lg">{item.title}</h3>
                  <div className="flex gap-2 mb-2">
                    <span className="bg-gradient-to-r from-purple-500/80 to-pink-500/80 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 backdrop-blur-sm">
                      <ImageIcon className="w-3 h-3" />
                      Photo
                    </span>
                    <span className="bg-gradient-to-r from-blue-500/80 to-purple-500/80 text-white px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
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

      {/* Footer Decorative Gradient */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-gray-900 to-transparent pointer-events-none"></div>
    </div>
  );
};
