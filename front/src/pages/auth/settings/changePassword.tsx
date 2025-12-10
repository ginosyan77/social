import { SubmitHandler, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useState } from "react";
import { Axios } from "../../../lib/api";
import { IResponse, setPassword } from "../../../types";
import { motion, AnimatePresence } from "framer-motion";
import { FaLock, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";

const ChangePassword: React.FC = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<setPassword>();
  const [err, setErr] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(true); // Default dark mode from Settings

  const handleSetting: SubmitHandler<setPassword> = (data) => {
    setIsLoading(true);
    setErr("");
    Axios.patch("/update/password", data)
      .then(() => {
        setErr("Password updated successfully!");
        
        setTimeout(() => navigate("/login"), 1500);
      })
      .catch((err) => {
        if (axios.isAxiosError(err)) {
          const errRep = err.response?.data as IResponse;
          setErr(errRep.message);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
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

        <motion.h2
          className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white mb-8 text-center tracking-tight"
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
        >
          Change Password
        </motion.h2>

        <AnimatePresence>
          {err && (
            <motion.div
              className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
                err.includes("successfully") ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200" : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
              } shadow-md`}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.3 }}
            >
              {err.includes("successfully") ? (
                <FaCheckCircle className="text-green-600 dark:text-green-400 text-lg" />
              ) : (
                <FaExclamationCircle className="text-red-600 dark:text-red-400 text-lg" />
              )}
              <span className="font-medium">{err}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.form
          onSubmit={handleSubmit(handleSetting)}
          className="space-y-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            {errors.oldPassword && (
              <motion.p
                className="text-red-400 dark:text-red-500 text-sm mb-2"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                {errors.oldPassword.message}
              </motion.p>
            )}
            <label className="block text-gray-200 dark:text-gray-300 text-sm font-semibold mb-2">
              Old Password
            </label>
            <div className="relative">
              <motion.input
                {...register("oldPassword", { required: "Please enter your old password" })}
                type="password"
                placeholder="Enter your old password"
                className="w-full px-4 py-3 rounded-xl bg-gray-800/80 dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600/50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-300"
                whileFocus={{ scale: 1.03, boxShadow: "0 0 10px rgba(168, 85, 247, 0.5)" }}
                animate={{ scale: [1, 1.01, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <FaLock className="absolute right-4 top-1/2 transform -translate-y-1/2 text-purple-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            {errors.newPassword && (
              <motion.p
                className="text-red-400 dark:text-red-500 text-sm mb-2"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                {errors.newPassword.message}
              </motion.p>
            )}
            <label className="block text-gray-200 dark:text-gray-300 text-sm font-semibold mb-2">
              New Password
            </label>
            <div className="relative">
              <motion.input
                {...register("newPassword", { required: "Please enter your new password" })}
                type="password"
                placeholder="Enter your new password"
                className="w-full px-4 py-3 rounded-xl bg-gray-800/80 dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600/50 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-300"
                whileFocus={{ scale: 1.03, boxShadow: "0 0 10px rgba(168, 85, 247, 0.5)" }}
                animate={{ scale: [1, 1.01, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <FaLock className="absolute right-4 top-1/2 transform -translate-y-1/2 text-purple-400" />
            </div>
          </motion.div>

          <motion.button
            type="submit"
            disabled={isLoading}
            className={`relative w-full py-3 px-6 rounded-xl font-semibold text-white transition-all duration-300 shadow-lg overflow-hidden ${
              isLoading
                ? "bg-gray-500 cursor-not-allowed"
                : "bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900"
            }`}
            whileHover={{ scale: isLoading ? 1 : 1.05, boxShadow: isLoading ? "none" : "0 10px 20px rgba(0, 0, 0, 0.3)" }}
            whileTap={{ scale: isLoading ? 1 : 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              animate={{ x: [-100, 200] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              style={{ display: isLoading ? "none" : "block" }}
            />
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
        </motion.form>

        <motion.div
          className="mt-8 text-center text-gray-400 dark:text-gray-500 text-sm space-y-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
        >
          <p className="font-semibold text-gray-300 dark:text-gray-400">Secure your account</p>
          <p>Update your password to keep your account safe and protected.</p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ChangePassword;