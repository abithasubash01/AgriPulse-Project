import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute – wraps routes that require authentication.
 * - If not logged in → redirect to "/" and open auth modal.
 * - If role is specified and doesn't match → show "wrong role" screen.
 */
export const ProtectedRoute = ({ children, role }) => {
  const { user, isAuthChecking, setIsAuthModalOpen } = useAuth();
  const location = useLocation();

  // If still verifying stored session, show smooth cyber loader
  if (isAuthChecking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 animate-pulse">
        <div className="w-12 h-12 rounded-2xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center shadow-[0_0_25px_rgba(6,182,212,0.4)]">
          <div className="w-6 h-6 border-2 border-[#00FF88] border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-xs font-mono text-cyan-400 font-semibold tracking-wider">
          Verifying AgriPulse Auth Session...
        </p>
      </div>
    );
  }

  // Not logged in
  if (!user?.isLoggedIn) {
    // Open the auth modal so user can log in immediately
    setTimeout(() => setIsAuthModalOpen(true), 100);
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // Role mismatch
  if (role && user.role !== role) {
    const correctPath = user.role === 'buyer' ? '/buyer' : '/farmer';
    return (
      <div className="max-w-md mx-auto mt-24 text-center animate-fadeIn">
        <div className="glass-panel rounded-2xl p-8 space-y-4 border border-amber-500/30">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 mx-auto flex items-center justify-center">
            <span className="text-3xl">⚠️</span>
          </div>
          <h2 className="text-xl font-extrabold text-amber-400 font-tech">
            Access Restricted
          </h2>
          <p className="text-sm text-gray-400">
            Your account is registered as a <span className="text-white font-bold capitalize">{user.role}</span>.
            This page is for <span className="text-white font-bold capitalize">{role}s</span> only.
          </p>
          <a
            href={correctPath}
            className="inline-block mt-4 px-6 py-2.5 rounded-xl bg-[#00FF88] text-black text-sm font-extrabold hover:brightness-110 transition-all shadow-[0_0_15px_rgba(0,255,136,0.3)]"
          >
            Go to your {user.role === 'buyer' ? 'Buyer' : 'Farmer'} Dashboard →
          </a>
        </div>
      </div>
    );
  }

  return children;
};
