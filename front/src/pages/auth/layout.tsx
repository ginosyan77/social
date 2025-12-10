import { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { IResponse, IUser } from "../../types";
import { Axios } from "../../lib/api";

export const Layout = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<IUser | null>(null);
  const [requestCount, setRequestCount] = useState<number>(0);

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
          setRequestCount(res.data.payload?.length || 0);
        })
        .catch(() => setRequestCount(0));
    }
  }, [user]);

  return (
    user && (
      <>
        {/* Navbar */}
        <nav className="bg-gray-900 text-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-wide">Ginosyan's</h1>

            <div className="flex space-x-6">
              <NavLink
                to=""
                end
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Profile
              </NavLink>

              <NavLink
                to="/profile/posts"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Posts
              </NavLink>

              <NavLink
                to="/profile/followers"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Followers
              </NavLink>

              <NavLink
                to="/profile/followings"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Followings
              </NavLink>

              {/* Requests բեյջով */}
              <NavLink
                to="/profile/requests"
                className={({ isActive }) =>
                  `relative px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Requests
                {requestCount > 0 && (
                  <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {requestCount}
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/profile/search"
                end
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Search
              </NavLink>

              <NavLink
                to="/profile/settings"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-purple-500"
                      : "hover:bg-gray-700"
                  }`
                }
              >
                Settings
              </NavLink>
            </div>
          </div>
        </nav>

        {/* Page Content */}
        <div>
          <Outlet context={{ user, setUser }} />
        </div>
      </>
    )
  );
};
