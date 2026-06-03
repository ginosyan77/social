import { useNavigate, useOutletContext } from "react-router-dom";
import { IContext } from "../../types";
import { Axios } from "../../lib/api";
import { Users, UserPlus, Edit, LogOut, Camera } from "lucide-react";

export const Profile = () => {
  const { user } = useOutletContext<IContext>();
  const navigate = useNavigate();

  const handleLogout = () => {
    Axios.post("/logout").then(() => navigate("/login"));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 page-container">
      <div className="w-full max-w-md bg-gray-800/90 backdrop-blur-xl shadow-2xl rounded-3xl p-8 sm:p-10 text-center border border-gray-700/50 relative overflow-hidden">
        {/* Decorative gradient background */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-3xl"></div>
        
        {/* Profile Picture with Camera Icon - Neomorphic */}
        <div className="relative inline-block group z-10">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full blur-lg opacity-50 group-hover:opacity-70 transition-opacity"></div>
          <img
            src={
              user.picture
                ? import.meta.env.VITE_BASE + user.picture
                : import.meta.env.VITE_DEFAULT_PIC
            }
            alt="Profile"
            className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full mx-auto shadow-2xl border-4 border-transparent bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-border object-cover transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
            style={{ borderImage: 'linear-gradient(135deg, #3b82f6, #a855f7, #ec4899) 1' }}
          />
          <div className="absolute bottom-0 right-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-2.5 rounded-full shadow-lg shadow-purple-500/50 border-4 border-gray-800 group-hover:scale-110 group-hover:shadow-purple-500/70 transition-all duration-300">
            <Camera className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Username */}
        <h2 className="mt-6 text-3xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent z-10 relative">{user?.name}</h2>
        <p className="text-gray-400 text-sm mt-1 z-10 relative">{user?.surname}</p>

        {/* Followers / Following - Neomorphic Cards */}
        <div className="mt-10 flex justify-around text-gray-300 bg-gray-800/80 rounded-2xl p-6 border border-gray-700/50 shadow-lg shadow-gray-900/50 z-10 relative">
          <div className="flex flex-col items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-lg">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">{user.followers?.length || 0}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Followers</span>
          </div>
          <div className="w-px h-16 bg-gradient-to-b from-transparent via-gray-600 to-transparent"></div>
          <div className="flex flex-col items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-lg">
              <UserPlus className="w-6 h-6 text-purple-400" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">{user.following?.length || 0}</span>
            <span className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Following</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-10 flex flex-col space-y-4 z-10 relative">
          <button className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white font-bold shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-2">
            <Edit className="w-5 h-5" />
            Edit Profile
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-3.5 rounded-xl bg-gray-800/80 text-gray-300 font-semibold border-2 border-gray-700/50 hover:bg-gray-700/80 hover:border-gray-600/50 hover:text-white transition-all duration-300 flex items-center justify-center gap-2 shadow-lg"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
