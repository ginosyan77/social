import { useState } from "react";
import { Link, Outlet, useOutletContext } from "react-router-dom";
import { IContext } from "../../../types";

export const Settings = () => {
  const context = useOutletContext<IContext>();
  const [darkMode, setDarkMode] = useState(true); 

  const buttonBaseClasses = 
    "group relative block w-full py-4 text-center font-extrabold tracking-wider text-white rounded-2xl shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02] border-2 border-transparent hover:border-indigo-200/50 animate-slide-up overflow-hidden flex items-center justify-center space-x-3";
    
  const hoverOverlay = 
    "absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none z-10";

  const commonColorScheme = 
    "bg-gradient-to-br from-indigo-500/90 to-indigo-700/90 hover:from-indigo-600 hover:to-indigo-800";


  const particleEffect = (color: string) => (
    <div className={`absolute inset-0 z-0 opacity-20`}>
        {/* Shimmer effect for extra luxury - փայլը դարձնում ենք ավելի սպիտակ՝ պլատինե էֆեկտի համար */}
        <div className={`absolute top-0 left-0 w-full h-full ${color} opacity-10 animate-shimmer-slow`}></div>
    </div>
  );

  return (
    <div className={`min-h-screen py-12 px-4 sm:px-8 ${darkMode ? "bg-black" : "bg-gradient-to-br from-gray-50 via-indigo-50 to-rose-50"} transition-colors duration-700 relative overflow-hidden`}>
      
      {/* Շքեղ Ֆոնային Էֆեկտներ */}
      <div className="absolute inset-0 z-0">
        <div className={`w-full h-full ${darkMode ? "opacity-10" : "opacity-30"}`}>
            {/* Կենտրոնանում ենք մեկ գույնի վրա՝ Indigo */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply opacity-20 blur-3xl animate-blob"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-400 rounded-full mix-blend-multiply opacity-20 blur-3xl animate-blob delay-500"></div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto rounded-[3rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden bg-white/95 dark:bg-gray-900/95 backdrop-blur-md transition-all duration-500 relative z-10 border-4 border-white/10">
        
        {/* Header - Ավելի Շքեղ Տեսք */}
        <div className={`p-10 ${darkMode ? "bg-gray-800/80 text-white" : "bg-gradient-to-r from-gray-100 to-white text-gray-900"} rounded-t-[3rem]`}>
          <h1 className="text-4xl sm:text-5xl font-black text-center animate-fade-in drop-shadow-md">
            Control Panel
          </h1>
          <p className="mt-3 text-center text-gray-500 dark:text-gray-300 font-light italic animate-slide-up">
            Master your digital realm: customize everything with style
          </p>
          <div className="mt-8 flex justify-center items-center gap-5 animate-slide-up delay-100">
            <span className="text-md font-medium text-gray-700 dark:text-gray-200 uppercase tracking-widest">
              Theme: {darkMode ? "Onyx Dark" : "Crystal Light"}
            </span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`relative w-20 h-9 rounded-full transition-colors duration-500 shadow-inner focus:outline-none focus:ring-4 focus:ring-indigo-500/50 ${
                darkMode ? "bg-indigo-900" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-7 h-7 bg-white rounded-full shadow-lg transform transition-transform duration-500 ease-in-out ${
                  darkMode ? "translate-x-10 bg-indigo-300" : "translate-x-0 bg-white"
                }`}
              >
                 {darkMode ? "🌙" : "☀️"}
              </span>
            </button>
          </div>
        </div>

        {/* Profile Links - Միատարր Շքեղ Կոճակներ */}
        <div className={`p-8 ${darkMode ? "bg-gray-900/80 text-white" : "bg-white/80 text-gray-900"} space-y-4`}>
          <div className="grid gap-6 sm:grid-cols-3">
            
            {/* 1. Change Password Button - Միատարր Indigo/Platinum */}
            <Link
              to="changePassword"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-0`}
            >
              {particleEffect("bg-white")}
              <span className="relative z-20 text-xl">🔒</span>
              <span className="relative z-20">Change Password</span>
              <div className={hoverOverlay}></div>
            </Link>

            {/* 2. Account Privacy Button - Միատարր Indigo/Platinum */}
            <Link
              to="accountPrivacy"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-100`}
            >
              {particleEffect("bg-white")}
              <span className="relative z-20 text-xl">🛡️</span>
              <span className="relative z-20">Account Privacy</span>
              <div className={hoverOverlay}></div>
            </Link>

            {/* 3. Choose Profile Picture Button - Միատարր Indigo/Platinum */}
            <Link
              to="image-pickker"
              className={`${buttonBaseClasses} ${commonColorScheme} delay-200`}
            >
              {particleEffect("bg-white")}
              <span className="relative z-20 text-xl">📸</span>
              <span className="relative z-20">Choose Profile Picture</span>
              <div className={hoverOverlay}></div>
            </Link>
          </div>
        </div>

        {/* Outlet for nested routes */}
        <div className={`p-8 ${darkMode ? "bg-gray-900/90 text-white" : "bg-white/95 text-gray-900"} transition-all duration-500 rounded-b-[3rem] border-t-2 border-white/10`}>
          <Outlet context={context} />
        </div>
      </div>
    </div>
  );
};