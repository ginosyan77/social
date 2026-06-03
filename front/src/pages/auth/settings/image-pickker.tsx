import { useRef, useState } from "react";
import { Axios } from "../../../lib/api";
import { IContext, IResponse } from "../../../types";
import { useNavigate, useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaCamera, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import { Camera, Star } from "lucide-react";

const ImagePicker: React.FC = () => {
  const picInput = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const navigate = useNavigate();
  const { user, setUser } = useOutletContext<IContext>();
  const [darkMode, setDarkMode] = useState(true);

  const handlePreview = () => {
    if (picInput.current?.files) {
      const file = picInput.current.files[0];
      setPreview(URL.createObjectURL(file));
      setStatusMessage(null);
    }
  };

  const handleUpload = () => {
    if (picInput.current?.files) {
      setIsUploading(true);
      setStatusMessage(null);
      const file = picInput.current.files[0];
      const form = new FormData();
      form.append("picture", file);

      Axios.patch<IResponse<string>>("/profile/upload", form)
        .then((res) => {
          setUser({ ...user, picture: res.data.payload });
          setStatusMessage({
            type: "success",
            text: "Profile picture uploaded successfully!",
          });
          setTimeout(() => navigate("/profile"), 1500);
        })
        .catch(() => {
          setStatusMessage({
            type: "error",
            text: "Failed to upload profile picture. Please try again.",
          });
        })
        .finally(() => {
          setIsUploading(false);
        });
    }
  };

  return (
    <div className={`min-h-screen py-12 px-4 sm:px-8 ${darkMode ? "bg-gray-900" : "bg-gradient-to-br from-indigo-100 via-purple-50 to-purple-100"} transition-colors duration-500 relative overflow-hidden flex items-center justify-center`}>
      {/* Decorative Background Elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full mix-blend-multiply opacity-15 animate-pulse-slow"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-full mix-blend-multiply opacity-15 animate-pulse-slow delay-500"></div>
      <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-gradient-to-br from-purple-300 to-transparent rounded-full mix-blend-multiply opacity-10 animate-pulse-slow delay-200"></div>

      <motion.div
        className={`relative bg-white dark:bg-gray-800 bg-opacity-90 backdrop-blur-md rounded-3xl shadow-2xl w-full max-w-md p-8 overflow-hidden border border-gray-200/30 dark:border-gray-700/30 animate-slide-up`}
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {/* Decorative Gradient Layer */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-300/10 to-purple-300/10 pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col items-center space-y-6 animate-fade-in">
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-lg flex items-center gap-3">
              <Camera className="w-8 h-8" />
              Upload Profile Picture
            </h1>
            <p className="text-gray-300 text-center max-w-md flex items-center gap-2">
              <Star className="w-5 h-5" />
              Personalize your profile with a new photo
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-200">Dark Mode</span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                darkMode ? "bg-indigo-600" : "bg-gray-300"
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

        <AnimatePresence>
          {statusMessage && (
            <motion.div
              className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
                statusMessage.type === "success"
                  ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                  : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
              } shadow-md`}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, type: "spring", stiffness: 120 }}
            >
              {statusMessage.type === "success" ? (
                <FaCheckCircle className="text-green-600 dark:text-green-400 text-lg" />
              ) : (
                <FaExclamationCircle className="text-red-600 dark:text-red-400 text-lg" />
              )}
              <span className="font-medium">{statusMessage.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          className="flex justify-center mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5, type: "spring", stiffness: 100 }}
        >
          <motion.button
            onClick={() => picInput.current?.click()}
            disabled={isUploading}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all duration-300 shadow-md ${
              isUploading
                ? "bg-gray-500 cursor-not-allowed"
                : "bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
            }`}
            whileHover={{ scale: isUploading ? 1 : 1.05, boxShadow: isUploading ? "none" : "0 10px 20px rgba(0, 0, 0, 0.2)" }}
            whileTap={{ scale: isUploading ? 1 : 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <FaCamera className="text-lg" />
            Choose a Picture
          </motion.button>
        </motion.div>

        <input
          type="file"
          accept="image/*"
          ref={picInput}
          className="hidden"
          onChange={handlePreview}
        />

        {/* Preview Section with Unified Upload/Cancel Buttons */}
        <AnimatePresence>
          {preview && (
            <motion.div
              className="mt-8 text-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.4, type: "spring", stiffness: 120 }}
            >
              <p className="mb-3 text-gray-600 dark:text-gray-400 font-medium">Preview:</p>
              <motion.img
                src={preview}
                className="w-48 h-48 object-cover rounded-full border-4 border-indigo-200 dark:border-gray-700 mx-auto shadow-lg"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.4, type: "spring", stiffness: 100 }}
              />

              <div className="mt-4 flex justify-center gap-4">
                {["Upload", "Cancel"].map((type) => {
                  const isUpload = type === "Upload";
                  return (
                    <motion.button
                      key={type}
                      onClick={isUpload ? handleUpload : () => setPreview("")}
                      disabled={isUploading}
                      className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-white shadow-md transition-all duration-300 w-48 ${
                        isUploading
                          ? "bg-gray-500 cursor-not-allowed"
                          : isUpload
                          ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                          : "bg-red-500 hover:bg-red-600"
                      }`}
                      whileHover={{ scale: isUploading ? 1 : 1.05 }}
                      whileTap={{ scale: isUploading ? 1 : 0.95 }}
                    >
                      {isUpload ? "Upload Picture" : "Cancel"}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          className="mt-8 text-center text-gray-600 dark:text-gray-400 text-sm space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4, type: "spring", stiffness: 100 }}
        >
          <p className="font-medium">Add or change it, you're always ugly 😄</p>
          <p>Choose a picture to make your profile stand out.</p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ImagePicker;
