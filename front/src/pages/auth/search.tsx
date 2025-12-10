import { useEffect, useState } from "react";
import { IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";
import { Image } from "../../lib/helpers/image";
import { useNavigate } from "react-router-dom";
import { useDebounce } from "../../lib/hooks/useDebounce";

export const Search = () => {
  const myId = Number(localStorage.getItem("myId") || "0");

  const [text, setText] = useState("");
  const searchText = useDebounce(text, 500);
  const [users, setUsers] = useState<IUser[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchText){
      return setUsers([]);
    }
    
    Axios
    .get<IResponse<IUser[]>>(`/search/${searchText}`)
      .then((res) => setUsers(res.data.payload))
      .catch(() => setUsers([]));
      
  }, [searchText]);

  const handleCardClick = (userId: number) => {
    if (userId === myId) {
      navigate("/profile");
    } else {
      navigate(`/profile/${userId}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 relative overflow-hidden py-12 px-4 sm:px-8">
      {/* Decorative Background Elements */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full mix-blend-multiply opacity-20 animate-pulse-slow"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-400 to-purple-500 rounded-full mix-blend-multiply opacity-20 animate-pulse-slow delay-700"></div>
      <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-gradient-to-br from-blue-300 to-transparent rounded-full mix-blend-multiply opacity-10 animate-pulse-slow delay-400"></div>

      {/* Header */}
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-800 dark:text-gray-100 mb-8 drop-shadow-lg text-center animate-fade-in">
        Find Your Friends
      </h1>

      {/* Search Input */}
      <div className="flex justify-center mb-10 max-w-2xl mx-auto relative">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name or surname..."
          className="w-full p-4 pr-12 rounded-full bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-purple-500 shadow-lg transition-all duration-300 ease-in-out"
        />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-300 text-2xl animate-pulse-slow">
          🔍
        </span>
      </div>

      {/* Users Count */}
      <p className="text-center text-gray-600 dark:text-gray-300 mb-10 font-semibold text-lg animate-slide-up">
        {users.length} user{users.length !== 1 ? "s" : ""} found
      </p>

      {/* Users Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
        {users.map((user) => (
          <div
            key={user.id}
            onClick={() => handleCardClick(user.id)}
            className="relative group cursor-pointer bg-white dark:bg-gray-800 rounded-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-105 transition-all duration-500 ease-in-out overflow-hidden"
          >
            {/* Gradient Border */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>

            {/* Card Content */}
            <div className="relative z-10 p-6 flex flex-col items-center">
              <Image
                src={user.picture}
                className="w-24 h-24 rounded-full object-cover border-4 border-white dark:border-gray-700 shadow-md mb-4 transition-transform duration-300 group-hover:scale-110"
                alt={`${user.name} ${user.surname}`}
              />
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 mb-3 text-center">
                {user.name} {user.surname}
              </h2>

              {/* Badges */}
              <div className="flex gap-2 mb-4 flex-wrap justify-center">
                <span className="bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 group-hover:animate-bounce">
                  Friend
                </span>
                <span className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 group-hover:animate-bounce delay-100">
                  Online
                </span>
                <span className="bg-pink-100 dark:bg-pink-900 text-pink-700 dark:text-pink-300 px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 group-hover:animate-bounce delay-200">
                  Gamer
                </span>
              </div>

              {/* Optional Overlay Info */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl flex items-center justify-center text-white text-center p-4 pointer-events-none">
                <p className="text-sm font-medium">
                  View <span className="font-bold">{user.name}'s</span> profile
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Decorative Gradient */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-purple-100 dark:from-gray-900 to-transparent pointer-events-none"></div>
    </div>
  );
};