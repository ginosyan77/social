import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse, IUser } from "../../types";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export const Followings = () => {
  const [account, setAccount] = useState<IUser[]>();
  const [isLoading, setIsLoading] = useState(false);
  // Դիզայնի համապատասխանության համար փոխում ենք անունը և դարձնում Dark Mode-ը True
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    Axios.get<IResponse<IUser[]>>("/following")
      .then((res) => {
        setAccount(res.data.payload || res.data);
        setIsLoading(false);
      })
      .catch(() => {
        setIsLoading(false);
      });
  }, []);

  // Handle follow/unfollow (Նախկին ֆունկցիոնալը պահպանված է)
  const handleUnfollow = (id: number) => {
    setIsLoading(true);
    // Օգտագործում ենք Axios.post(`/account/follow/${id}`)՝ ենթադրելով, որ այն նաև անհետևելու (unfollow) ֆունկցիա ունի։
    Axios.post(`/account/follow/${id}`)
      .then(() => {
        // Հաջողությամբ անհետևելու դեպքում հեռացնում ենք օգտատիրոջը ցուցակից
        setAccount(prev => prev?.filter(user => user.id !== id));
        setIsLoading(false);
      })
      .catch(() => {
        setIsLoading(false);
      });
  };

  return (
    // Կիրառում ենք Followers-ի ֆոնային ոճը
    <div
      className={`min-h-screen py-16 px-4 sm:px-8 ${
        isDarkMode
          ? "bg-gray-950" // Deeper dark mode
          : "bg-gradient-to-br from-gray-50 via-white to-pink-50" // Softer light mode
      } transition-colors duration-700 relative overflow-hidden flex items-center justify-center`}
    >
      <style>{`
        @keyframes subtle-float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(10px, -10px) scale(1.01); }
        }
        .animate-subtle-float {
          animation: subtle-float 15s ease-in-out infinite;
        }
      `}</style>
      
      {/* Background Decorative elements - Կիրառում ենք Followers-ի գույները և անիմացիան */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-gradient-to-br from-pink-500 to-fuchsia-600 rounded-full mix-blend-multiply opacity-15 animate-subtle-float"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mix-blend-multiply opacity-15 animate-subtle-float delay-1000"></div>

      <motion.div
        // Կիրառում ենք Followers-ի բլոկի ոճը
        className={`relative ${
          isDarkMode ? "bg-gray-900" : "bg-white"
        } bg-opacity-95 backdrop-blur-xl rounded-3xl shadow-3xl w-full max-w-xl p-10 overflow-hidden border ${
          isDarkMode ? "border-gray-800" : "border-gray-200"
        } transform hover:shadow-4xl transition-shadow duration-500`}
        initial={{ opacity: 0, y: 70, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-300/5 to-purple-300/5 pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col items-center space-y-7">
          <motion.h1
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6 }}
            className={`text-4xl sm:text-5xl font-black ${
              isDarkMode ? "text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-300" : "text-gray-900"
            } drop-shadow-md`}
          >
            Following List 💫
          </motion.h1>
          <p
            className={`text-center max-w-md ${
              isDarkMode ? "text-gray-400" : "text-gray-600"
            }`}
          >
            People you’re currently following.
          </p>

          {/* Dark mode toggle - Նմանեցնում ենք Followers-ին */}
          <div className="flex items-center gap-3 pt-2">
            <span
              className={`text-sm font-medium ${
                isDarkMode ? "text-gray-400" : "text-gray-500"
              }`}
            >
              Light ☀️
            </span>
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`relative w-16 h-8 rounded-full transition-all duration-500 shadow-inner focus:outline-none focus:ring-4 focus:ring-fuchsia-500/50 ${
                isDarkMode ? "bg-fuchsia-700 shadow-fuchsia-900/50" : "bg-gray-200 shadow-gray-400/50"
              }`}
            >
              <span
                className={`absolute top-0.5 w-7 h-7 rounded-full shadow-lg transform transition-transform duration-500 flex items-center justify-center ${
                  isDarkMode ? "translate-x-8 bg-white" : "translate-x-0.5 bg-yellow-400"
                }`}
              >
                 {isDarkMode ? (
                    <svg className="w-5 h-5 text-fuchsia-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
                 ) : (
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                 )}
              </span>
            </button>
            <span
              className={`text-sm font-medium ${
                isDarkMode ? "text-fuchsia-300" : "text-gray-500"
              }`}
            >
              Dark 🌙
            </span>
          </div>
        </div>

        {/* Followings list or loader */}
        <div className="space-y-4 mt-8">
          {isLoading ? (
            <div className="flex items-center justify-center gap-3 py-6">
              <svg
                className="animate-spin h-6 w-6 text-fuchsia-500"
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
              <span
                className={isDarkMode ? "text-gray-400" : "text-gray-600"}
              >
                Fetching your followings...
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
                // Կիրառում ենք Followers-ի ցուցակի ոճը
                className={`group flex items-center justify-between transition-all duration-300 ${
                  isDarkMode
                    ? "bg-gray-800/70 shadow-xl shadow-gray-900/50"
                    : "bg-white/80 shadow-lg shadow-pink-100/50"
                } p-4 sm:p-5 rounded-2xl border-l-4 ${ // Ձախ կողմի բորդյուր՝ տեսքը փոփոխելու համար
                  isDarkMode
                    ? "border-pink-500/70 hover:border-pink-400"
                    : "border-fuchsia-400/80 hover:border-fuchsia-600"
                } hover:ring-2 ring-opacity-50 ring-fuchsia-500`}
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
                      className="w-16 h-16 rounded-full object-cover border-4 border-white dark:border-gray-800 shadow-xl ring-2 ring-fuchsia-300/50"
                    />
                     <div className={`absolute -inset-0.5 rounded-full border-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
                        isDarkMode ? "border-pink-400" : "border-fuchsia-600"
                     } blur-sm`}></div>
                  </motion.div>
                  <div className="text-left truncate">
                      <motion.p
                        whileHover={{ x: 3 }}
                        className={`text-xl font-bold transition-colors duration-300 truncate ${
                          isDarkMode
                            ? "text-gray-100 group-hover:text-pink-400"
                            : "text-gray-800 group-hover:text-fuchsia-600"
                        }`}
                      >
                        {item.name} {item.surname}
                      </motion.p>
                      {/* Ավելացված username-ի տողը */}
                      <p className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                        @{item.name.toLowerCase()}_{item.id} 
                      </p>
                  </div>
                </Link>

                {/* Unfollow Button - Օգտագործում ենք նույն կոճակի ոճը (բայց կարմիր/վարդագույն գրադիենտով) */}
                <motion.button
                  onClick={() => handleUnfollow(item.id)}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-6 py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all duration-300 shadow-lg flex-shrink-0 ${
                    isLoading ? "opacity-50 cursor-not-allowed" : ""
                  } bg-gradient-to-r from-red-600 to-pink-700 text-white hover:from-red-700 hover:to-pink-800 shadow-red-500/30`}
                  disabled={isLoading}
                >
                  Unfollow
                </motion.button>
              </motion.div>
            ))
          ) : (
            <div className="py-10 text-center">
              <p
                className={`text-xl font-medium ${
                  isDarkMode ? "text-gray-500" : "text-gray-500"
                }`}
              >
                You aren't following anyone yet... 😟
              </p>
              <p className={`mt-2 ${isDarkMode ? "text-gray-600" : "text-gray-400"}`}>
                Find someone great to follow!
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};