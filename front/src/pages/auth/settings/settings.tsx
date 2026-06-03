import { Link, Outlet, useOutletContext } from "react-router-dom";
import { IContext } from "../../../types";
import { Lock, Camera, Shield } from "lucide-react";

export const Settings = () => {
  const context = useOutletContext<IContext>(); 

  const buttonBaseClasses = 
    "group relative block w-full py-4 text-center font-extrabold tracking-wider text-white rounded-2xl shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02] border-2 border-transparent hover:border-indigo-200/50 animate-slide-up overflow-hidden flex items-center justify-center space-x-3";
    
  const hoverOverlay = 
    "absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none z-10";

  const commonColorScheme = 
    "bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 hover:shadow-lg hover:shadow-purple-500/50";


  const particleEffect = (color: string) => (
    <div className={`absolute inset-0 z-0 opacity-20`}>
        {/* Shimmer effect for extra luxury - փայլը դարձնում ենք ավելի սպիտակ՝ պլատինե էֆեկտի համար */}
        <div className={`absolute top-0 left-0 w-full h-full ${color} opacity-10 animate-shimmer-slow`}></div>
    </div>
  );

  return (
    <div className="min-h-screen page-container bg-gray-900 transition-colors duration-700 relative overflow-hidden">
      
      {/* Ֆոնային Էֆեկտներ - միասնական գույներ */}
      <div className="absolute inset-0 z-0">
        <div className="w-full h-full opacity-10">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>
      </div>

      <div className="content-container-medium rounded-[3rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden bg-gray-800/90 backdrop-blur-md transition-all duration-500 relative z-10 border-4 border-gray-700/50">
        
        {/* Header */}
        <div className="p-10 bg-gray-800/80 text-white rounded-t-[3rem]">
          <h1 className="text-4xl sm:text-5xl font-black text-center animate-fade-in drop-shadow-md text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
            Control Panel
          </h1>
          <p className="mt-3 text-center text-gray-400 font-light italic animate-slide-up">
            Master your digital realm: customize everything with style
          </p>
        </div>

        {/* Profile Links */}
        <div className="p-8 bg-gray-900/80 text-white space-y-4">
          <div className="grid gap-8 sm:grid-cols-3">
            
            {/* 1. Change Password Button - Միատարր Indigo/Platinum */}
            <Link
              to="changePassword"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-0`}
            >
              {particleEffect("bg-white")}
              <Lock className="relative z-20 w-6 h-6" />
              <span className="relative z-20">Change Password</span>
              <div className={hoverOverlay}></div>
            </Link>

            {/* 2. Account Privacy Button - Միատարր Indigo/Platinum */}
            <Link
              to="accountPrivacy"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-100`}
            >
              {particleEffect("bg-white")}
              <Shield className="relative z-20 w-6 h-6" />
              <span className="relative z-20">Account Privacy</span>
              <div className={hoverOverlay}></div>
            </Link>

            {/* 3. Choose Profile Picture Button - Միատարր Indigo/Platinum */}
            <Link
              to="image-pickker"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-200`}
            >
              {particleEffect("bg-white")}
              <Camera className="relative z-20 w-6 h-6" />
              <span className="relative z-20">Choose Profile Picture</span>
              <div className={hoverOverlay}></div>
            </Link>
          </div>
        </div>

        {/* Outlet for nested routes */}
        <div className="p-8 bg-gray-900/90 text-white transition-all duration-500 rounded-b-[3rem] border-t-2 border-gray-700/50">
          <Outlet context={context} />
        </div>
      </div>
    </div>
  );
};