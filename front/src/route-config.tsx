import { createBrowserRouter } from "react-router-dom";
import { Signup } from "./pages/general/signup";
import { Login } from "./pages/general/login";
import { Layout } from "./pages/auth/layout";
import { Posts } from "./pages/auth/posts";
// import { Search } from "./pages/auth/search";
import { Settings } from "./pages/auth/settings/settings";
import { Account } from "./pages/auth/account";
import AccountPrivacy from "./pages/auth/settings/accountPrivacy";
import ChangePassword from "./pages/auth/settings/changePassword";
import { Profile } from "./pages/auth/profile";
import ImagePicker from "./pages/auth/settings/image-pickker";
import { Followers } from "./pages/auth/followers";
import { Followings } from "./pages/auth/followings";
import { Search } from "./pages/auth/search";
import { Requests } from "./pages/auth/requests";
import { Comment } from "./pages/auth/comments";
import { Feed } from "./pages/auth/feed";
import { Hashtag } from "./pages/auth/hashtag";
import { Notifications } from "./pages/auth/notifications";
import { Trending } from "./pages/auth/trending";
import { ActivityFeed } from "./pages/auth/activity";
import { Stories } from "./pages/auth/stories";
import { Messages } from "./pages/auth/messages";
import { Saved } from "./pages/auth/saved";

export const router = createBrowserRouter([
  {
    path: "",
    element: <Login />,
  },
  {
    path: "signup",
    element: <Signup />,
  },
  {
    path: "login",
    element: <Login />,
  },
  {
    path: "profile",
    element: <Layout />,
    children: [
      { path: "", element: <Profile /> },
      { path: ":id", element: <Account /> },
      { path: "search", element: <Search /> },
      { path: "feed", element: <Feed /> },
      {path: "posts",element: <Posts />},
      { path: "comment/:id", element: <Comment /> },
      { path: "hashtag/:hash", element: <Hashtag /> },
      { path: "notifications", element: <Notifications /> },
      { path: "trending", element: <Trending /> },
      { path: "activity", element: <ActivityFeed /> },
      { path: "stories", element: <Stories /> },
      { path: "messages", element: <Messages /> },
      { path: "saved", element: <Saved /> },
      
      { path: "followers", element: <Followers/>},
      { path: "followings", element: <Followings/>},
      { path: "requests", element: <Requests/>},
      { 
        path: "settings", 
        element: <Settings />,
        children: [
          { path: "changePassword", element: <ChangePassword /> },
          { path: "image-pickker", element: <ImagePicker /> },
          { path: "accountPrivacy", element: <AccountPrivacy /> },
        ],
      },
    ],
  },
]);
