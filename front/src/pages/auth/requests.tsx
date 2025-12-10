import { useState, useEffect } from "react";
import { Axios } from "../../lib/api";
import { IRequest, IResponse } from "../../types";
import { Image } from "../../lib/helpers/image";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

export const Requests = () => {
  const [requests, setRequests] = useState<IRequest[]>([]);
  const [darkMode, setDarkMode] = useState(true);
  const navigate = useNavigate(); 

  useEffect(() => {
    Axios.get<IResponse<IRequest[]>>("/requests").then((response) => {
      setRequests(response.data.payload || []);
    });
  }, []);

  const handleAccept = async (id: number) => {
    try {
      await Axios.patch(`/requests/accept/${id}`);
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDecline = async (id: number) => {
    try {
      await Axios.patch(`/requests/decline/${id}`);
      setRequests(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      console.error(err);
    }
  };
  
  const handleNavigateToProfile = (userId: number, event: React.MouseEvent<HTMLDivElement>) => {
    navigate(`/profile/${userId}`);
  };

  return (
    <div
      className={`min-h-screen py-16 px-4 sm:px-8 ${
        darkMode
          ? "bg-gray-950" // Ավելի մուգ ֆոն
          : "bg-gray-50" // Ավելի բաց ֆոն
      } transition-colors duration-700 relative overflow-hidden flex flex-col items-center font-sans`}
    >
      {/* Background Decorations - Ավելի հանգիստ գույներ և մեծ չափեր */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-fuchsia-600 rounded-full mix-blend-multiply opacity-5 animate-pulse-slow filter blur-3xl"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-sky-500 rounded-full mix-blend-multiply opacity-5 animate-pulse-slow delay-500 filter blur-3xl"></div>
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-multiply opacity-3 animate-pulse-slow delay-200 filter blur-3xl"></div>

      <motion.div
        className={`relative ${
          darkMode ? "bg-gray-800" : "bg-white"
        } bg-opacity-95 backdrop-blur-xl rounded-2xl shadow-2xl shadow-black/20 w-full max-w-xl lg:max-w-2xl p-6 sm:p-10 overflow-hidden border ${
          darkMode ? "border-gray-700/50" : "border-gray-200"
        }`}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Header */}
        <div className="flex flex-col items-center space-y-4 mb-10">
          <h1
            className={`text-3xl sm:text-4xl font-extrabold ${
              darkMode ? "text-white" : "text-gray-900"
            } drop-shadow-md tracking-tight`}
          >
            👋 Follow Requests ({requests.length})
          </h1>
          <div className="flex items-center gap-3">
            <span className={`text-sm font-medium ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
              Dark Mode
            </span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-14 h-7 rounded-full transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                darkMode
                  ? "bg-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800"
                  : "bg-gray-300 focus:ring-gray-400 focus:ring-offset-white"
              }`}
              aria-checked={darkMode}
              role="switch"
            >
              <span
                className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-lg transform transition-transform duration-500 ease-in-out flex items-center justify-center ${
                  darkMode ? "translate-x-7" : "translate-x-0"
                }`}
              >
                {darkMode ? "🌙" : "☀️"}
              </span>
            </button>
          </div>
        </div>

        {requests.length > 0 ? (
          <div className="flex flex-col gap-4">
            {requests.map((r, index) => (
              <motion.div
                key={r.id}
                onClick={(e) => handleNavigateToProfile(r.user.id, e)} // ԱՅՍՏԵՂ Է ՆԱՎԻԳԱՑԻԱՆ
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1, type: "spring", stiffness: 150 }}
                whileHover={{ 
                  scale: 1.01, // Ավելի նուրբ էֆեկտ
                  boxShadow: darkMode ? "0 15px 20px -5px rgba(0, 0, 0, 0.4)" : "0 10px 15px -3px rgba(100, 100, 100, 0.2)",
                  transition: { duration: 0.2 } 
                }}
                className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 rounded-xl border transition-all duration-300 cursor-pointer ${ // Ավելացրել ենք cursor-pointer
                  darkMode
                    ? "bg-gray-700/50 hover:bg-gray-700 border-gray-600/50 shadow-xl"
                    : "bg-white hover:bg-gray-50 border-gray-200 shadow-lg"
                }`}
              >
                {/* Avatar + Name */}
                <div className="flex items-center gap-4 mb-4 sm:mb-0">
                  {r.user.picture ? (
                    <Image
                      src={r.user.picture}
                      alt={r.user.name}
                      className="w-14 h-14 rounded-full object-cover border-3 border-fuchsia-400/80 shadow-md"
                    />
                  ) : (
                    <div className="w-14 h-14 bg-fuchsia-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md border-3 border-fuchsia-400/80">
                      {r.user.name?.[0]?.toUpperCase() || "❓"}
                    </div>
                  )}
                  <div className="flex flex-col">
                    <span
                      className={`font-extrabold text-lg ${
                        darkMode ? "text-white" : "text-gray-900"
                      } leading-tight`}
                    >
                      {r.user.name || "Unknown"}
                    </span>
                    {r.user.surname && (
                      <span className="text-sky-400 text-sm font-medium mt-0.5">
                        @{r.user.surname}
                      </span>
                    )}
                    <span className={`text-xs mt-1 ${darkMode ? "text-gray-400" : "text-gray-500"}`}>
                      wants to follow you
                    </span>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 ml-auto sm:ml-0 flex-shrink-0">
                  <motion.button
                    onClick={() => handleAccept(r.id)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold rounded-full shadow-lg transition-all duration-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
                  >
                    Accept
                  </motion.button>
                  <motion.button
                    onClick={() => handleDecline(r.id)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-2 bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white font-semibold rounded-full shadow-lg transition-all duration-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2"
                  >
                    Decline
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className={`text-center py-12 rounded-xl border-dashed border-2 ${
              darkMode
                ? "border-gray-600/70 bg-gray-700/20"
                : "border-gray-300 bg-gray-50"
            } transition-colors duration-300`}
          >
            <p className={`text-2xl font-semibold ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
              
            </p>
            <p className={`text-md mt-2 ${darkMode ? "text-gray-500" : "text-gray-400"}`}>
              No new follow requests found.
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};