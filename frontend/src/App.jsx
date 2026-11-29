import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { CyberBackground } from './components/CyberBackground';
import { Header } from './components/Header';
import { FarmerDashboard } from './components/FarmerDashboard';
import { MandiExplorer } from './components/MandiExplorer';
import { MandiComparison } from './components/MandiComparison';
import { Marketplace } from './components/Marketplace';
import { AlertsManager } from './components/AlertsManager';
import { WeatherWidget } from './components/WeatherWidget';
import { AIDiseaseScanner } from './components/AIDiseaseScanner';
import { GovtSchemes } from './components/GovtSchemes';
import { AuthModal } from './components/AuthModal';
import { VoiceAssistant } from './components/VoiceAssistant';
import { BuyerDashboardRoot } from './components/buyer/BuyerDashboardRoot';
import { FarmerDashboardRoot } from './components/farmer/FarmerDashboardRoot';
import { ProtectedRoute } from './components/ProtectedRoute';
import { NotFoundPage } from './components/NotFoundPage';
import { ChatDrawer } from './components/chat/ChatDrawer';
import { ChatProvider } from './context/ChatContext';
import { CheckCircle2 } from 'lucide-react';

/* ─── Smart landing: redirect logged-in users to their dashboard ── */
const LandingRedirect = () => {
  const { user } = useAuth();

  if (user?.isLoggedIn) {
    if (user.role === 'buyer') return <Navigate to="/buyer" replace />;
    if (user.role === 'farmer') return <Navigate to="/farmer" replace />;
  }

  return <FarmerDashboard />;
};

/* ─── Page wrapper that optionally shows WeatherWidget ──────────── */
const PageShell = ({ children, showWeather = false }) => (
  <>
    {showWeather && <WeatherWidget />}
    {children}
  </>
);

/* ─── Main routed content ──────────────────────────────────────── */
const MainContent = () => {
  const { toastMessage } = useApp();

  return (
    <div className="relative z-10 min-h-screen flex flex-col justify-between">
      <div>
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<PageShell showWeather><LandingRedirect /></PageShell>} />
            <Route path="/mandi" element={<PageShell showWeather><MandiExplorer /></PageShell>} />
            <Route path="/mandi/compare" element={<MandiComparison />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/alerts" element={<AlertsManager />} />
            <Route path="/health" element={<AIDiseaseScanner />} />
            <Route path="/schemes" element={<GovtSchemes />} />

            {/* Farmer protected routes */}
            <Route
              path="/farmer"
              element={
                <ProtectedRoute role="farmer">
                  <PageShell showWeather><FarmerDashboardRoot /></PageShell>
                </ProtectedRoute>
              }
            />

            {/* Buyer protected routes */}
            <Route
              path="/buyer"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerDashboardRoot />
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>

      {/* Footer */}
      <footer className="glass-panel border-t border-cyan-500/20 py-6 mt-12 bg-[#0B0F19]/90 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-[#00FF88] font-tech text-base">AgriPulse</span>
            <span>&copy; 2026 Pan-India Mandi SaaS Platform</span>
          </div>
          <p className="text-gray-500">
            Powered by Agmarknet &amp; Open Government Data (data.gov.in) | Built for Indian Farmers &amp; Traders
          </p>
        </div>
      </footer>

      {/* Floating Global Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 glass-panel glass-card-glow-green px-5 py-3 rounded-2xl border border-emerald-500/50 text-[#00FF88] text-xs font-extrabold shadow-[0_0_20px_rgba(0,255,136,0.4)] animate-bounce flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-[#00FF88]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals & Overlays */}
      <AuthModal />
      <VoiceAssistant />
      <ChatDrawer />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppProvider>
          <SocketProvider>
            <NotificationProvider>
              <ChatProvider>
                <div className="relative min-h-screen bg-[#0B0F19] text-gray-100 selection:bg-cyan-500 selection:text-black">
                  <CyberBackground />
                  <MainContent />
                </div>
              </ChatProvider>
            </NotificationProvider>
          </SocketProvider>
        </AppProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
