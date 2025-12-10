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
// import { Comments } from "./pages/auth/comments";
// import { Comments } from "./pages/auth/comments";
// import { Requests } from "./pages/auth/requests";

export const router = createBrowserRouter([
  {
    path: "",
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

      {path: "posts",element: <Posts />},
      { path: "comment/:id", element: <Comment /> },
      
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
