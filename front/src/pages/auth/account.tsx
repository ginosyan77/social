import { Outlet, useParams, useNavigate } from "react-router-dom";
import { Axios } from "../../lib/api";
import { type IAccount, type IPost } from "../../types";
import { Image } from "../../lib/helpers/image";
import { useHttp } from "../../lib/hooks/useHttp";
import { useState } from "react";
import { Ban, Flag, MoreVertical } from "lucide-react";

export const Account = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [followLoading, setFollowLoading] = useState(false);
  const { loading, data: account, error, refetch } = useHttp<IAccount>(
    "/account/" + id,
    { method: "GET" }
  );

  const handleFollow = async () => {
    if (followLoading || account?.connection.requested) {
      return;
    }

    setFollowLoading(true);
    try {
      await Axios.post("/account/follow/" + id);
      await refetch();
    } finally {
      setFollowLoading(false);
    }
  };

  const followLabel = account?.connection.following
    ? "Following"
    : account?.connection.requested
      ? "Requested"
      : followLoading
        ? "Following..."
        : "Follow";

  const handleBlock = () => {
    if (!confirm("Are you sure you want to block this user?")) return;
    
    Axios.post(`/block/${id}`)
      .then(() => {
        alert("User blocked successfully");
        navigate("/profile");
      })
      .catch((err) => {
        console.error("Error blocking user:", err);
        alert("Failed to block user");
      });
  };

  const handleReport = () => {
    if (!reportReason.trim()) {
      alert("Please provide a reason for reporting");
      return;
    }

    Axios.post(`/report/${id}`, { reason: reportReason })
      .then(() => {
        alert("User reported successfully. Thank you for your report.");
        setShowReportModal(false);
        setReportReason("");
      })
      .catch((err) => {
        console.error("Error reporting user:", err);
        alert("Failed to report user");
      });
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-start py-10 px-4 relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      
      {loading && (
        <div className="flex flex-col items-center gap-4 z-10 relative">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading...</p>
        </div>
      )}
      {error && <p className="text-red-400 text-lg z-10 relative">{error}</p>}

      {account && (
        <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-2xl shadow-gray-900/50 border border-gray-700/50 w-full max-w-4xl flex flex-col items-center p-8 gap-6 z-10 relative">
          
          {/* PROFILE HEADER */}
          <div className="flex flex-col md:flex-row items-center md:items-start w-full gap-6">
            {/* Profile Picture */}
            <div className="relative w-40 h-40 md:w-44 md:h-44 group flex-shrink-0">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full blur-lg opacity-50 group-hover:opacity-70 transition-opacity"></div>
              <Image
                src={account.picture}
                className="relative w-full h-full rounded-full border-4 border-transparent bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-border object-cover shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"
              />
              <span className="absolute -bottom-2 right-0 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-1 text-xs rounded-full shadow-lg shadow-green-500/50 font-semibold">
                Online
              </span>
            </div>

            {/* Name / Stats / Bio */}
            <div className="flex-1 flex flex-col items-center md:items-start gap-4 w-full">
              <div className="flex items-center gap-4 flex-wrap">
                <h1 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-wide">
                  {account.name} {account.surname}
                </h1>
                <button
                  onClick={handleFollow}
                  disabled={followLoading || account.connection?.requested}
                  className={`px-6 py-2.5 rounded-full font-semibold shadow-lg transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 
                    ${
                      account.connection?.following
                        ? "bg-gray-700 hover:bg-gray-600 text-gray-200"
                        : account.connection?.requested
                          ? "bg-yellow-500/80 text-white cursor-default"
                        : "bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
                    } ${followLoading ? "opacity-70 cursor-not-allowed" : ""}`}
                >
                  {followLabel}
                </button>
                
                {/* More Options Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="p-2 rounded-full bg-gray-700/50 hover:bg-gray-700 transition-colors"
                  >
                    <MoreVertical className="w-5 h-5 text-gray-300" />
                  </button>
                  
                  {showMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-xl shadow-xl border border-gray-700/50 z-50 overflow-hidden">
                      <button
                        onClick={() => {
                          handleBlock();
                          setShowMenu(false);
                        }}
                        className="w-full px-4 py-3 text-left text-red-400 hover:bg-gray-700/50 transition-colors flex items-center gap-2"
                      >
                        <Ban className="w-4 h-4" />
                        Block User
                      </button>
                      <button
                        onClick={() => {
                          setShowReportModal(true);
                          setShowMenu(false);
                        }}
                        className="w-full px-4 py-3 text-left text-orange-400 hover:bg-gray-700/50 transition-colors flex items-center gap-2"
                      >
                        <Flag className="w-4 h-4" />
                        Report User
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="flex gap-8 text-gray-300 font-semibold text-sm mt-2 bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">{account.posts?.length || 0}</span>
                  <span className="text-xs text-gray-400 uppercase tracking-wide">Posts</span>
                </div>
                <div className="w-px h-12 bg-gradient-to-b from-transparent via-gray-600 to-transparent"></div>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">{account.followers?.length || 0}</span>
                  <span className="text-xs text-gray-400 uppercase tracking-wide">Followers</span>
                </div>
                <div className="w-px h-12 bg-gradient-to-b from-transparent via-gray-600 to-transparent"></div>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-blue-400 bg-clip-text text-transparent">{account.following?.length || 0}</span>
                  <span className="text-xs text-gray-400 uppercase tracking-wide">Following</span>
                </div>
              </div>
            </div>
          </div>

          {/* DIVIDER */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent my-6"></div>

          {/* POSTS GRID */}
          <div className="w-full grid grid-cols-3 gap-2 sm:gap-3">
            {account.posts?.length === 0 ? (
              <div className="col-span-3 text-center py-12">
                <p className="text-gray-400 text-lg">No posts yet</p>
              </div>
            ) : (
              account.posts?.map((post) => (
                <div 
                  key={post.id} 
                  className="relative group overflow-hidden rounded-xl cursor-pointer border-2 border-gray-700/50 hover:border-purple-500/50 transition-all duration-300 bg-gray-800/50"
                  onClick={() => navigate(`/profile/comment/${post.id}`)}
                >
                  <Image
                    src={post.picture}
                    className="w-full h-36 sm:h-48 object-cover transition-transform duration-500 group-hover:scale-110"
                  />

                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-white font-semibold text-sm">
                    View Post
                  </div>
                </div>
              ))
            )}
          </div>  
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-3xl p-8 max-w-md w-full border border-gray-700/50 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-4 bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
              Report User
            </h2>
            <p className="text-gray-400 mb-4">
              Please provide a reason for reporting {account?.name} {account?.surname}
            </p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Reason for reporting..."
              className="w-full px-4 py-3 rounded-xl bg-gray-700/80 border border-gray-600/50 text-white placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-orange-500/50 transition-all duration-300 mb-4 resize-none"
              rows={4}
            />
            <div className="flex gap-3">
              <button
                onClick={handleReport}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold shadow-lg shadow-orange-500/50 hover:shadow-orange-500/70 transition-all duration-300"
              >
                Submit Report
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportReason("");
                }}
                className="flex-1 py-3 rounded-xl bg-gray-700 text-gray-300 font-semibold hover:bg-gray-600 transition-all duration-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <Outlet />
    </div>
  );
};
