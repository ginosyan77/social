import { Outlet, useParams, useNavigate } from "react-router-dom";
import { Axios } from "../../lib/api";
import { type IAccount, type IPost } from "../../types";
import { Image } from "../../lib/helpers/image";
import { useHttp } from "../../lib/hooks/useHttp";

export const Account = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loading, data: account, error, refetch } = useHttp<IAccount>(
    "/account/" + id,
    { method: "GET" }
  );

  const handleFollow = () => {
    Axios.post("/account/follow/" + id).then(() => refetch());
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col items-center justify-start py-10 px-4">
      {loading && <p className="text-white text-xl animate-pulse">Loading...</p>}
      {error && <p className="text-red-400 text-lg">{error}</p>}

      {account && (
        <div className="bg-gray-900/80 backdrop-blur-md rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col items-center p-8 gap-6 animate-fadeIn">
          
          {/* PROFILE HEADER */}
          <div className="flex flex-col md:flex-row items-center md:items-start w-full gap-6">
            {/* Profile Picture */}
            <div className="relative w-40 h-40 md:w-44 md:h-44 group flex-shrink-0">
              <Image
                src={account.picture}
                className="w-full h-full rounded-full border-4 border-pink-500 object-cover shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 hover:shadow-pink-500/60"
              />
              <span className="absolute -bottom-2 right-0 bg-green-500 text-white px-2 py-1 text-xs rounded-full shadow-lg animate-pulse">
                Online
              </span>
            </div>

            {/* Name / Stats / Bio */}
            <div className="flex-1 flex flex-col items-center md:items-start gap-4 w-full">
              <div className="flex items-center gap-4">
                <h1 className="text-3xl font-extrabold text-white tracking-wide drop-shadow-lg">
                  {account.name} {account.surname}
                </h1>
                <button
                  onClick={handleFollow}
                  className={`px-6 py-2.5 rounded-full font-semibold shadow-lg transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 
                    ${
                      account.connection?.following
                        ? "bg-gray-700 hover:bg-gray-600 text-gray-200"
                        : "bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
                    }`}
                >
                  {account.connection?.following ? "You are Subscribed!" : "Follow"}
                </button>
              </div>

              {/* Stats */}
              <div className="flex gap-8 text-gray-300 font-semibold text-sm mt-2">
                <p><span className="text-white font-bold">{account.posts?.length || 0}</span> posts</p>
                <p><span className="text-white font-bold">{account.followers?.length || 0}</span> followers</p>
                <p><span className="text-white font-bold">{account.following?.length || 0}</span> following</p>
              </div>
            </div>
          </div>

          {/* DIVIDER */}
          <div className="w-full h-[1px] bg-gray-700 my-6"></div>

          {/* POSTS GRID */}
          <div className="w-full grid grid-cols-3 gap-1 sm:gap-2">
            {account.posts?.map((post) => (
              <div 
                key={post.id} 
                className="relative group overflow-hidden rounded-lg cursor-pointer border-2 border-transparent hover:border-pink-500 transition-all duration-300"
                onClick={() => navigate(`/profile/comment/${post.id}`)}
              >
                <Image
                  src={post.picture}
                  className="w-full h-full sm:h-36 md:h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-white font-semibold text-sm">
                  View
                </div>
              </div>
            ))}
          </div>  
        </div>
      )}

      <Outlet />
    </div>
  );
};
