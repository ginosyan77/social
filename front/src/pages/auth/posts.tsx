import { useEffect, useRef, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, Post, Title } from "../../types";
import { SubmitHandler, useForm } from "react-hook-form";
import { Link } from "react-router-dom";

export const Posts = () => {
  const picInput = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [darkMode, setDarkMode] = useState(true);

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

  console.log(posts);

  return (
    <div
      className={`min-h-screen py-12 px-4 sm:px-8 ${
        darkMode
          ? "bg-gray-900"
          : "bg-gradient-to-br from-purple-100 via-pink-50 to-blue-50"
      } transition-colors duration-500 relative overflow-hidden`}
    >
      {/* Decorative Background Elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply opacity-30 animate-pulse-slow"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-pink-300 rounded-full mix-blend-multiply opacity-30 animate-pulse-slow delay-500"></div>
      <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-blue-300 rounded-full mix-blend-multiply opacity-20 animate-pulse-slow delay-200"></div>

      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header & Dark Mode Toggle */}
        <div className="flex flex-col items-center space-y-4 animate-fade-in">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-800 dark:text-white">
            Upload Your Posts
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-center font-medium">
            Share your moments with beautiful images
          </p>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {darkMode ? "Dark Mode" : "Light Mode"}
            </span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-4 focus:ring-purple-400/50 ${
                darkMode ? "bg-blue-600" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
                  darkMode ? "translate-x-7" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit(handleUpload)}
          className={`bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-2xl space-y-6 animate-slide-up ${
            darkMode ? "text-white" : "text-gray-900"
          }`}
        >
          <h3 className="text-2xl font-bold text-center">
            {darkMode ? "🌟 Upload Picture Posts" : "📸 Upload Picture Posts"}
          </h3>

          <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0">
            <button
              type="button"
              onClick={() => picInput.current?.click()}
              className="group bg-gradient-to-r from-purple-500 to-purple-700 text-white px-6 py-3 rounded-xl hover:bg-gradient-to-r hover:from-purple-600 hover:to-purple-800 transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-1"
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
              className="flex-1 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-3 focus:outline-none focus:ring-4 focus:ring-purple-400 dark:text-white dark:placeholder-gray-400 placeholder-gray-500 transition-all duration-300"
            />
          </div>

          {preview && (
            <div className="mt-6 flex flex-col items-center space-y-4 animate-slide-up delay-100">
              <p className="text-gray-700 dark:text-gray-300 font-medium">Preview</p>
              <div className="relative group">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-64 h-64 object-cover rounded-2xl border-4 border-white dark:border-gray-700 shadow-xl transform group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl flex items-center justify-center text-white text-sm font-medium">
                  Looks great! Ready to upload?
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-green-500 to-green-700 text-white px-6 py-3 rounded-xl hover:bg-gradient-to-r hover:from-green-600 hover:to-green-800 transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-1"
                >
                  🚀 Upload
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreview("");
                    picInput.current!.value = "";
                  }}
                  className="bg-gradient-to-r from-red-500 to-red-700 text-white px-6 py-3 rounded-xl hover:bg-gradient-to-r hover:from-red-600 hover:to-red-800 transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-1"
                >
                  ❌ Cancel
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Posts Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {posts.map((item) => (
            <div
              key={item.id}
              className="relative group cursor-pointer bg-white dark:bg-gray-800 rounded-3xl shadow-xl hover:shadow-2xl transform hover:-translate-y-2 hover:scale-105 transition-all duration-500 overflow-hidden"
            >
              {/* Gradient Border */}
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-3xl opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>

              <img
                src={import.meta.env.VITE_BASE + item.picture}
                alt={item.title}
                className="w-full h-64 object-cover transform group-hover:scale-110 transition-transform duration-500"
              />

              {/* Overlay Info (pointer-events-none removed ✅) */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-3xl flex items-end p-6">
                <div className="w-full">
                  <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                  <div className="flex gap-2 mb-2">
                    <span className="bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-full text-xs font-medium">
                      📸 Photo
                    </span>
                    <span className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-3 py-1 rounded-full text-xs font-medium">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Decorative Gradient */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-purple-100 dark:from-gray-900 to-transparent pointer-events-none"></div>
    </div>
  );
};
