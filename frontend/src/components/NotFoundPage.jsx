import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home, Sprout } from 'lucide-react';

/**
 * NotFoundPage – styled 404 page matching the AgriPulse cyber theme.
 */
export const NotFoundPage = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 animate-fadeIn">
      <div className="glass-panel rounded-2xl p-10 max-w-lg w-full text-center space-y-6 border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.1)]">

        {/* Glowing 404 */}
        <div className="relative">
          <h1 className="text-8xl font-extrabold font-tech bg-clip-text text-transparent bg-gradient-to-r from-[#00FF88] via-cyan-400 to-emerald-400 leading-none">
            404
          </h1>
          <div className="absolute inset-0 text-8xl font-extrabold font-tech text-[#00FF88]/10 blur-xl leading-none">
            404
          </div>
        </div>

        {/* Icon */}
        <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 mx-auto flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-amber-400" />
        </div>

        {/* Message */}
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-white font-tech">
            Page Not Found
          </h2>
          <p className="text-sm text-gray-400">
            The page you are looking for doesn't exist or has been moved.
            Let's get you back to the fields.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#00FF88] text-black text-sm font-extrabold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,255,136,0.3)]"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
          <Link
            to="/marketplace"
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gray-800 text-gray-200 text-sm font-bold border border-gray-700 hover:border-cyan-500/50 hover:text-white transition-all"
          >
            <Sprout className="w-4 h-4" />
            Browse Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
};
