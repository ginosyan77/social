import { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { IRequest, IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";
import { User, FileText, Users, UserPlus, Bell, Search, Settings, Home, TrendingUp, Activity, Camera, MessageSquare, Menu, X } from "lucide-react";

export const Layout = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<IUser | null>(null);
  const [requestCount, setRequestCount] = useState<number>(0);
  const [notificationCount, setNotificationCount] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    Axios.get<IResponse>("/verify")
      .then((res) => {
        setUser(res.data.payload as IUser);
      })
      .catch(() => {
        navigate("/login");
      });
  }, []);

  useEffect(() => {
    if (user) {
      Axios.get<IResponse>("/requests")
        .then((res) => {
          setRequestCount((res.data.payload as IRequest[])?.length || 0);
        })
        .catch(() => setRequestCount(0));
      
      Axios.get<IResponse<number>>("/notifications/unread-count")
        .then((res) => {
          setNotificationCount(res.data.payload || 0);
        })
        .catch(() => setNotificationCount(0));
    }
  }, [user]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
      isActive
        ? "bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg shadow-blue-500/50"
        : "text-gray-300 hover:text-white hover:bg-gray-800/80"
    }`;

  const navItems = [
    { to: "/profile/feed", icon: Home, label: "Feed" },
    { to: "", icon: User, label: "Profile", end: true },
    { to: "/profile/posts", icon: FileText, label: "Posts" },
    { to: "/profile/followers", icon: Users, label: "Followers" },
    { to: "/profile/followings", icon: UserPlus, label: "Followings" },
    { to: "/profile/notifications", icon: Bell, label: "Notifications", badge: notificationCount },
    { to: "/profile/requests", icon: UserPlus, label: "Requests", badge: requestCount },
    { to: "/profile/search", icon: Search, label: "Search", end: true },
    { to: "/profile/trending", icon: TrendingUp, label: "Trending" },
    { to: "/profile/activity", icon: Activity, label: "Activity" },
    { to: "/profile/stories", icon: Camera, label: "Stories" },
    { to: "/profile/messages", icon: MessageSquare, label: "Messages" },
    { to: "/profile/settings", icon: Settings, label: "Settings" },
  ];

  return (
    user && (
      <div className="min-h-screen bg-gray-900 flex">
        {/* Desktop Sidebar Navigation - Instagram-like */}
        <aside className="hidden lg:flex flex-col w-64 bg-gray-900 border-r border-gray-800/50 fixed left-0 top-0 h-screen z-40">
          {/* Logo */}
          <div className="p-6 border-b border-gray-800/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/50">
                <User className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-extrabold tracking-wide bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Ginosyan's
              </h1>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 && (
                  <span className="ml-auto bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Mobile Top Navigation */}
        <nav className="lg:hidden fixed top-0 left-0 right-0 bg-gray-900 text-white shadow-2xl border-b border-gray-800/50 backdrop-blur-xl z-50">
          <div className="flex items-center justify-between h-16 px-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/50">
                <User className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-lg font-extrabold tracking-wide bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Ginosyan's
              </h1>
            </div>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-300 hover:text-white p-2"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile Menu Dropdown */}
          {mobileMenuOpen && (
            <div className="bg-gray-900 border-t border-gray-800/50 max-h-[calc(100vh-4rem)] overflow-y-auto">
              <nav className="p-4 space-y-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                    {item.badge && item.badge > 0 && (
                      <span className="ml-auto bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>
          )}
        </nav>

        {/* Main Content Area */}
        <main className="flex-1 lg:ml-64 pt-16 lg:pt-0">
          <div className="min-h-screen">
            <Outlet context={{ user, setUser }} />
          </div>
        </main>
      </div>
    )
  );
};
