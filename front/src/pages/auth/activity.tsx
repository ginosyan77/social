import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse } from "../../types";
import { useNavigate } from "react-router-dom";
import { Image } from "../../lib/helpers/image";
import { Heart, MessageCircle, UserPlus, Repeat2, Filter, Activity } from "lucide-react";

type ActivityType = 'all' | 'likes' | 'comments' | 'follows' | 'reposts';

interface IActivity {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'repost';
  fromUser: {
    id: number;
    name: string;
    surname: string;
    picture?: string;
  };
  post?: {
    id: number;
    picture?: string;
    title?: string;
  };
  targetUser?: {
    id: number;
    name: string;
    surname: string;
    picture?: string;
  };
  comment?: {
    content: string;
  };
  createdAt: number;
}

export const ActivityFeed = () => {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<IActivity[]>([]);
  const [filterType, setFilterType] = useState<ActivityType>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivity();
  }, [filterType]);

  const fetchActivity = () => {
    setLoading(true);
    const typeParam = filterType === 'all' ? '' : `?type=${filterType}`;
    
    Axios.get<IResponse<IActivity[]>>(`/activity${typeParam}`)
      .then((res) => {
        setActivities(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching activity:", err);
        setLoading(false);
      });
  };

  const handleActivityClick = (activity: IActivity) => {
    if (activity.post) {
      navigate(`/profile/comment/${activity.post.id}`);
    } else if (activity.targetUser) {
      navigate(`/profile/${activity.targetUser.id}`);
    } else if (activity.fromUser) {
      navigate(`/profile/${activity.fromUser.id}`);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="w-5 h-5 text-red-500 fill-red-500" />;
      case 'comment':
        return <MessageCircle className="w-5 h-5 text-blue-500" />;
      case 'follow':
        return <UserPlus className="w-5 h-5 text-purple-500" />;
      case 'repost':
        return <Repeat2 className="w-5 h-5 text-green-500" />;
      default:
        return null;
    }
  };

  const getActivityText = (activity: IActivity) => {
    const userName = activity.fromUser
      ? `${activity.fromUser.name} ${activity.fromUser.surname}`
      : "Someone";

    switch (activity.type) {
      case 'like':
        return `${userName} liked a post`;
      case 'comment':
        return `${userName} commented on a post`;
      case 'follow':
        return `${userName} started following ${activity.targetUser ? `${activity.targetUser.name} ${activity.targetUser.surname}` : 'someone'}`;
      case 'repost':
        return `${userName} reposted a post`;
      default:
        return "New activity";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading activity...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 page-container relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="content-container space-block z-10 relative">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl">
            <Activity className="w-10 h-10 text-purple-400" />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Activity Feed
            </h1>
            <p className="text-gray-400 mt-1">See what people you follow are doing</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-3">
          {(['all', 'likes', 'comments', 'follows', 'reposts'] as ActivityType[]).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-xl font-semibold transition-all duration-300 flex items-center gap-2 capitalize ${
                filterType === type
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-purple-500/50'
                  : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700/80'
              }`}
            >
              {getActivityIcon(type === 'all' ? 'like' : type)}
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Activities List */}
      <div className="content-container space-y-6 z-10 relative">
        {activities.length === 0 ? (
          <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No activity yet</h2>
            <p className="text-gray-400">Start following people to see their activity here!</p>
          </div>
        ) : (
          activities.map((activity) => (
            <div
              key={activity.id}
              onClick={() => handleActivityClick(activity)}
              className="bg-gray-800/90 backdrop-blur-xl rounded-2xl p-6 shadow-xl border border-gray-700/50 transition-all duration-300 cursor-pointer hover:shadow-purple-500/30 hover:border-purple-500/50"
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="flex-shrink-0 p-3 bg-gray-700/50 rounded-xl">
                  {getActivityIcon(activity.type)}
                </div>

                {/* User Avatar */}
                <div className="flex-shrink-0">
                  <Image
                    src={activity.fromUser?.picture}
                    className="w-12 h-12 rounded-full object-cover border-2 border-purple-500/50"
                    alt={activity.fromUser?.name || "User"}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold mb-1">
                    {getActivityText(activity)}
                  </p>
                  
                  {activity.comment && (
                    <p className="text-gray-400 text-sm mb-2 line-clamp-2">
                      "{activity.comment.content}"
                    </p>
                  )}
                  
                  {activity.post?.title && (
                    <p className="text-gray-400 text-sm mb-2 line-clamp-2">
                      Post: {activity.post.title}
                    </p>
                  )}

                  <p className="text-gray-500 text-xs">
                    {new Date(activity.createdAt * 1000).toLocaleString()}
                  </p>
                </div>

                {/* Post Preview */}
                {activity.post?.picture && (
                  <div className="flex-shrink-0">
                    <img
                      src={import.meta.env.VITE_BASE + activity.post.picture}
                      alt="Post"
                      className="w-20 h-20 rounded-lg object-cover border border-gray-700/50"
                    />
                  </div>
                )}

                {/* Target User Avatar (for follows) */}
                {activity.targetUser && (
                  <div className="flex-shrink-0">
                    <Image
                      src={activity.targetUser.picture}
                      className="w-12 h-12 rounded-full object-cover border-2 border-blue-500/50"
                      alt={activity.targetUser.name || "User"}
                    />
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

