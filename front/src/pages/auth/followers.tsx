import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, IUser } from "../../types";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Users, Sparkles, Frown } from "lucide-react";

export const Followers = () => {
  const [account, setAccount] = useState<IUser[]>();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    Axios.get<IResponse<IUser[]>>("/followers")
      .then((res) => {
        setAccount(res.data.payload || res.data);
        setIsLoading(false);
      })
      .catch(() => {
        setIsLoading(false);
      });
  }, []);

  const handleFollowBack = async (item: IUser) => {
    setIsLoading(true);
    try {
      await Axios.post(`/account/follow/${item.id}`);
      setAccount((prev) =>
        prev?.map((f) =>
          f.id === item.id ? { ...f, isYouFollowing: true } : f
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Custom float animation for background elements
    <div className="min-h-screen page-container bg-gray-900 transition-colors duration-700 relative overflow-hidden flex items-center justify-center">
      <style>{`
        @keyframes subtle-float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(10px, -10px) scale(1.01); }
        }
        .animate-subtle-float {
          animation: subtle-float 15s ease-in-out infinite;
        }
      `}</style>
      
      {/* Background Decorative elements - միասնական գույներ */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-subtle-float"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-subtle-float delay-1000"></div>

      <motion.div
        className="relative bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-3xl w-full max-w-xl p-10 overflow-hidden border border-gray-700/50 transform hover:shadow-4xl transition-shadow duration-500"
        initial={{ opacity: 0, y: 70, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Gradient overlay - միասնական գույներ */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col items-center space-y-7">
          <motion.h1
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6 }}
            className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 drop-shadow-md"
          >
            <span className="flex items-center gap-3">
              <Users className="w-10 h-10" />
              Your Followers
            </span>
          </motion.h1>
          <p className="text-center max-w-md text-gray-400">
            These wonderful people have joined your community.
          </p>
        </div>

        {/* Followers List */}
        <div className="space-y-4 mt-8">
          {isLoading ? (
            <div className="flex items-center justify-center gap-3 py-6">
              <div className="w-6 h-6 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-gray-400">
                Fetching your followers...
              </span>
            </div>
          ) : account && account.length > 0 ? (
            account.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -70 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: index * 0.12 }}
                whileHover={{ scale: 1.03, x: 7, boxShadow: "0 10px 20px rgba(0,0,0,0.15)" }}
                className="group flex items-center justify-between transition-all duration-300 bg-gray-800/70 shadow-xl shadow-gray-900/50 p-4 sm:p-5 rounded-2xl border-r-4 border-purple-500/70 hover:border-purple-400 hover:ring-2 ring-opacity-50 ring-purple-500"
              >
                {/* Փոփոխություն: Ամբողջ տեղեկատվության բլոկը փաթաթված է Link-ով */}
                <Link to={`/profile/${item.id}`} className="flex items-center space-x-4 flex-grow min-w-0">
                  {/* Profile Picture */}
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="relative flex-shrink-0"
                  >
                    <img
                      src={
                        item.picture
                          ? import.meta.env.VITE_BASE + item.picture
                          : import.meta.env.VITE_DEFAULT_PIC
                      }
                      className="w-16 h-16 rounded-full object-cover border-4 border-gray-800 shadow-xl ring-2 ring-purple-500/50"
                    />
                     <div className="absolute -inset-0.5 rounded-full border-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 border-purple-400 blur-sm"></div>
                  </motion.div>
                  <div className="text-left truncate">
                      <motion.p
                        whileHover={{ x: 3 }}
                        className="text-xl font-bold transition-colors duration-300 truncate text-gray-100 group-hover:text-purple-400"
                      >
                        {item.name} {item.surname}
                      </motion.p>
                      <p className="text-sm text-gray-400">
                        @{item.name.toLowerCase()}_{item.id} 
                      </p>
                  </div>
                </Link>

                {/* Follow / Follow Back / Subscribed Button - Մնում է Link-ի դրսում */}
                <motion.button
                  onClick={() => handleFollowBack(item)}
                  whileHover={{ scale: item.isYouFollowing ? 1 : 1.08 }}
                  whileTap={{ scale: item.isYouFollowing ? 1 : 0.95 }}
                  className={`px-6 py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all duration-300 shadow-lg flex-shrink-0 ${
                    isLoading ? "opacity-50 cursor-not-allowed" : ""
                  } ${
                    item.isYouFollowing
                      ? // Subscribed/Following Back (Mutual)
                        "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-purple-500/30 cursor-default"
                      : // Follow Back (Action)
                        "bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white hover:shadow-purple-500/50 shadow-purple-500/30"
                  }`}
                  disabled={isLoading || item.isYouFollowing}
                >
                  <span className="flex items-center gap-2">
                    {item.isYouFollowing ? (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Subscribed
                      </>
                    ) : (
                      "Follow Back"
                    )}
                  </span>
                </motion.button>
              </motion.div>
            ))
          ) : (
            <div className="py-10 text-center">
              <div className="flex flex-col items-center gap-3">
                <Frown className="w-12 h-12 text-gray-500" />
                <p className="text-xl font-medium text-gray-500">
                  No followers found yet.
                </p>
              </div>
              <p className="mt-2 text-gray-400">
                Share your profile to grow your community!
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};