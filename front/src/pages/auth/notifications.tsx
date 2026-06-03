import { useEffect, useState } from "react";
import { Axios } from "../../lib/api";
import { IResponse } from "../../types";
import { useNavigate } from "react-router-dom";
import { Image } from "../../lib/helpers/image";
import { Heart, MessageCircle, UserPlus, Check, CheckCheck, Bell, X, Repeat2 } from "lucide-react";

interface INotification {
  id: number;
  userId: number;
  fromUserId: number;
  type: 'like' | 'comment' | 'follow' | 'repost';
  postId: number | null;
  read: number;
  createdAt: number;
  fromUser?: {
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
}

export const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = () => {
    setLoading(true);
    Axios.get<IResponse<INotification[]>>("/notifications")
      .then((res) => {
        setNotifications(res.data.payload || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching notifications:", err);
        setLoading(false);
      });
  };

  const handleMarkAsRead = (id: number) => {
    Axios.patch(`/notifications/read/${id}`)
      .then(() => {
        setNotifications(prev =>
          prev.map(n => n.id === id ? { ...n, read: 1 } : n)
        );
      })
      .catch((err) => console.error("Error marking notification as read:", err));
  };

  const handleMarkAllAsRead = () => {
    Axios.patch("/notifications/read-all")
      .then(() => {
        setNotifications(prev =>
          prev.map(n => ({ ...n, read: 1 }))
        );
      })
      .catch((err) => console.error("Error marking all as read:", err));
  };

  const handleNotificationClick = (notification: INotification) => {
    if (notification.read === 0) {
      handleMarkAsRead(notification.id);
    }
    
    if (notification.postId) {
      navigate(`/profile/comment/${notification.postId}`);
    } else if (notification.type === 'follow') {
      navigate(`/profile/${notification.fromUserId}`);
    }
  };

  const getNotificationIcon = (type: string) => {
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
        return <Bell className="w-5 h-5 text-gray-400" />;
    }
  };

  const getNotificationText = (notification: INotification) => {
    const userName = notification.fromUser
      ? `${notification.fromUser.name} ${notification.fromUser.surname}`
      : "Someone";

    switch (notification.type) {
      case 'like':
        return `${userName} liked your post`;
      case 'comment':
        return `${userName} commented on your post`;
      case 'follow':
        return `${userName} started following you`;
      case 'repost':
        return `${userName} reposted your post`;
      default:
        return "New notification";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-300 font-semibold">Loading notifications...</p>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => n.read === 0).length;

  return (
    <div className="min-h-screen bg-gray-900 page-container relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-br from-pink-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>

      {/* Header */}
      <div className="content-container space-block z-10 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl">
              <Bell className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Notifications
              </h1>
              <p className="text-gray-400 mt-1">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 flex items-center gap-2"
            >
              <CheckCheck className="w-5 h-5" />
              <span className="hidden sm:inline">Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <div className="content-container space-y-6 z-10 relative">
        {notifications.length === 0 ? (
          <div className="bg-gray-800/90 backdrop-blur-xl rounded-3xl p-12 text-center border border-gray-700/50 shadow-xl">
            <Bell className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-300 mb-2">No notifications</h2>
            <p className="text-gray-400">You're all caught up! Check back later for updates.</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              onClick={() => handleNotificationClick(notification)}
              className={`bg-gray-800/90 backdrop-blur-xl rounded-2xl p-6 shadow-xl border transition-all duration-300 cursor-pointer hover:shadow-purple-500/30 ${
                notification.read === 0
                  ? "border-purple-500/50 shadow-purple-500/20"
                  : "border-gray-700/50"
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="flex-shrink-0 p-3 bg-gray-700/50 rounded-xl">
                  {getNotificationIcon(notification.type)}
                </div>

                {/* User Avatar */}
                <div className="flex-shrink-0">
                  <Image
                    src={notification.fromUser?.picture}
                    className="w-12 h-12 rounded-full object-cover border-2 border-purple-500/50"
                    alt={notification.fromUser?.name || "User"}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold mb-1">
                    {getNotificationText(notification)}
                  </p>
                  {notification.post?.title && (
                    <p className="text-gray-400 text-sm line-clamp-2 mb-2">
                      "{notification.post.title}"
                    </p>
                  )}
                  <p className="text-gray-500 text-xs">
                    {new Date(notification.createdAt * 1000).toLocaleString()}
                  </p>
                </div>

                {/* Post Preview */}
                {notification.post?.picture && (
                  <div className="flex-shrink-0">
                    <img
                      src={import.meta.env.VITE_BASE + notification.post.picture}
                      alt="Post"
                      className="w-16 h-16 rounded-lg object-cover border border-gray-700/50"
                    />
                  </div>
                )}

                {/* Read Status */}
                <div className="flex-shrink-0">
                  {notification.read === 0 ? (
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  ) : (
                    <Check className="w-5 h-5 text-gray-500" />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

