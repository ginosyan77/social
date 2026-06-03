import { useForm } from "react-hook-form";
import { Axios } from "../../../lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { FaLock, FaUnlock, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import { IResponse } from "../../../types";
import { Settings, Star } from "lucide-react";

interface PrivacyFormData {
  privacy: boolean;
}

const AccountPrivacy: React.FC = () => {
  const { register, handleSubmit, watch } = useForm<PrivacyFormData>({
    defaultValues: {
      privacy: false,
    },
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [darkMode, setDarkMode] = useState(true); // Default dark mode from Settings

  const handlePrivacy = async (data: { privacy: boolean }) => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      await Axios.patch<IResponse>("/account/set", {
        privacy: !!data.privacy,
      });
      setStatusMessage({
        type: "success",
        text: "Privacy settings updated successfully!",
      });
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: "Failed to update privacy settings. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`min-h-screen py-12 px-4 sm:px-8 ${darkMode ? "bg-gray-900" : "bg-gradient-to-br from-purple-100 via-pink-50 to-blue-50"} transition-colors duration-500 relative overflow-hidden flex items-center justify-center`}>
      {/* Decorative Background Elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full mix-blend-multiply opacity-20 animate-pulse-slow"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-gradient-to-br from-pink-400 to-purple-500 rounded-full mix-blend-multiply opacity-20 animate-pulse-slow delay-500"></div>
      <div className="absolute top-1/3 left-1/2 w-72 h-72 bg-gradient-to-br from-blue-300 to-transparent rounded-full mix-blend-multiply opacity-10 animate-pulse-slow delay-200"></div>

      <motion.div
        className={`relative bg-white dark:bg-gray-800 bg-opacity-90 backdrop-blur-md rounded-3xl shadow-2xl w-full max-w-md p-8 overflow-hidden border border-gray-200/30 dark:border-gray-700/30 animate-slide-up`}
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      >
        {/* Decorative Gradient Layer */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-300/10 to-pink-300/10 pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col items-center space-y-6 animate-fade-in">
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white drop-shadow-lg flex items-center gap-3">
              <Settings className="w-8 h-8" />
              Privacy Settings
            </h1>
            <p className="text-gray-300 text-center max-w-md flex items-center gap-2">
              <Star className="w-5 h-5" />
              Control who sees your account
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-200">Dark Mode</span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-400 ${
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

        <motion.form
          onSubmit={handleSubmit(handlePrivacy)}
          className="flex flex-col items-center gap-8 mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <motion.div
            className="flex items-center justify-between bg-gradient-to-r from-purple-50 dark:from-gray-700 to-purple-100 dark:to-gray-800 p-5 rounded-xl border border-purple-200/50 dark:border-gray-600/50 w-full animate-slide-up"
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <div className="flex items-center gap-4">
              <motion.span
                className="text-3xl"
                animate={{ rotate: watch("privacy") ? 0 : 360, scale: watch("privacy") ? 1.1 : 1 }}
                transition={{ duration: 0.4 }}
              >
                {watch("privacy") ? <FaLock className="text-purple-600" /> : <FaUnlock className="text-green-500" />}
              </motion.span>
              <label
                htmlFor="privacy"
                className="text-gray-800 dark:text-gray-200 font-semibold text-lg cursor-pointer select-none"
              >
                Make my account private
              </label>
            </div>
            <div className="relative inline-block w-14 h-7">
              <input
                type="checkbox"
                {...register("privacy")}
                id="privacy"
                className="peer opacity-0 w-0 h-0"
              />
              <motion.label
                htmlFor="privacy"
                className="absolute inset-0 rounded-full bg-gray-300 dark:bg-gray-600 cursor-pointer transition-colors duration-300 peer-checked:bg-purple-600"
                animate={{ backgroundColor: watch("privacy") ? "#9333ea" : "#d1d5db" }}
              >
                <motion.span
                  className="absolute left-1 top-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 peer-checked:translate-x-7"
                  animate={{ x: watch("privacy") ? 28 : 4 }}
                />
              </motion.label>
            </div>
          </motion.div>

          <motion.button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3 px-6 rounded-xl font-semibold text-white transition-all duration-300 shadow-lg ${
              isLoading
                ? "bg-gray-500 cursor-not-allowed"
                : "bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900"
            }`}
            whileHover={{ scale: isLoading ? 1 : 1.05, boxShadow: isLoading ? "none" : "0 10px 20px rgba(0, 0, 0, 0.2)" }}
            whileTap={{ scale: isLoading ? 1 : 0.95 }}
            transition={{ duration: 0.2 }}
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-3">
                <svg
                  className="animate-spin h-5 w-5 text-white"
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
                Saving...
              </div>
            ) : (
              "Save"
            )}
          </motion.button>

          <motion.p
            className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-2 justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
          >
            <motion.span
              className={`inline-block transform transition-transform duration-300 ${
                watch("privacy") ? "rotate-0" : "rotate-12"
              }`}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.3 }}
            >
              {watch("privacy") ? <FaLock className="text-purple-600" /> : <FaUnlock className="text-green-500" />}
            </motion.span>
            Current state: {watch("privacy") ? "Private" : "Public"}
          </motion.p>
        </motion.form>

        <AnimatePresence>
          {statusMessage && (
            <motion.div
              className={`mt-6 p-4 rounded-xl flex items-center gap-3 ${
                statusMessage.type === "success"
                  ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                  : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
              } shadow-md`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.3 }}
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
          className="mt-8 text-center text-gray-600 dark:text-gray-400 text-sm space-y-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          <p>Private accounts are only visible to approved followers.</p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default AccountPrivacy;