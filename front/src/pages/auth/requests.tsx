import { useState, useEffect } from "react";
import { Axios } from "../../lib/api";
import { IRequest, IResponse } from "../../types";
import { Image } from "../../lib/helpers/image";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { UserPlus, HelpCircle } from "lucide-react";

export const Requests = () => {
  const [requests, setRequests] = useState<IRequest[]>([]);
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
    <div className="min-h-screen py-16 px-4 sm:px-8 bg-gray-900 transition-colors duration-700 relative overflow-hidden flex flex-col items-center font-sans">
      {/* Background Decorations - միասնական գույներ */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-full blur-3xl animate-pulse delay-500"></div>

      <motion.div
        className="relative bg-gray-800/90 backdrop-blur-xl rounded-2xl shadow-2xl shadow-gray-900/50 w-full max-w-xl lg:max-w-2xl p-6 sm:p-10 overflow-hidden border border-gray-700/50"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        {/* Header */}
        <div className="flex flex-col items-center space-y-4 mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold flex items-center gap-3 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 drop-shadow-md tracking-tight">
            <UserPlus className="w-8 h-8" />
            Follow Requests ({requests.length})
          </h1>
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
                  scale: 1.01,
                  boxShadow: "0 15px 20px -5px rgba(0, 0, 0, 0.4)",
                  transition: { duration: 0.2 } 
                }}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 rounded-xl border border-gray-700/50 transition-all duration-300 cursor-pointer bg-gray-800/70 hover:bg-gray-800 shadow-xl"
              >
                {/* Avatar + Name */}
                <div className="flex items-center gap-4 mb-4 sm:mb-0">
                  {r.user.picture ? (
                    <Image
                      src={r.user.picture}
                      alt={r.user.name}
                      className="w-14 h-14 rounded-full object-cover border-3 border-purple-500/50 shadow-md"
                    />
                  ) : (
                    <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md border-3 border-purple-500/50">
                      {r.user.name?.[0]?.toUpperCase() || <HelpCircle className="w-6 h-6" />}
                    </div>
                  )}
                  <div className="flex flex-col">
                    <span className="font-extrabold text-lg text-white leading-tight">
                      {r.user.name || "Unknown"}
                    </span>
                    {r.user.surname && (
                      <span className="text-purple-400 text-sm font-medium mt-0.5">
                        @{r.user.surname}
                      </span>
                    )}
                    <span className="text-xs mt-1 text-gray-400">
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
            className="text-center py-12 rounded-xl border-dashed border-2 border-gray-700/50 bg-gray-800/30 transition-colors duration-300"
          >
            <p className="text-2xl font-semibold text-gray-300">
              
            </p>
            <p className="text-md mt-2 text-gray-400">
              No new follow requests found.
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};