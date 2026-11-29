import React, { createContext, useContext, useState, useEffect } from "react";
import { auth } from "../config/firebase";
import { signOut } from "firebase/auth";

const AuthContext = createContext();

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Detect dev mode (Vite exposes import.meta.env.DEV)
const IS_DEV = import.meta.env.DEV;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("agripulse_user");
    return saved ? JSON.parse(saved) : null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  // Validate stored token on app boot
  useEffect(() => {
    const validateSession = async () => {
      const saved = localStorage.getItem("agripulse_user");
      if (!saved) {
        setIsAuthChecking(false);
        return;
      }

      try {
        const parsed = JSON.parse(saved);
        if (!parsed.accessToken) {
          setUser(null);
          setIsAuthChecking(false);
          return;
        }

        // In dev mode, trust the stored token without hitting /profile
        // (avoids failure when DB / Firebase are unavailable locally)
        if (IS_DEV && parsed.isLoggedIn) {
          setIsAuthChecking(false);
          return;
        }

        // Check if token is valid with /api/auth/profile
        const res = await fetch(`${API_URL}/auth/profile`, {
          headers: {
            Authorization: `Bearer ${parsed.accessToken}`,
          },
        });

        if (res.ok) {
          const profileData = await res.json();
          setUser((prev) => ({
            ...prev,
            ...profileData.data,
            isLoggedIn: true,
            accessToken: parsed.accessToken,
          }));
        } else if (res.status === 401) {
          // Token expired, attempt refresh
          const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
          });

          if (refreshRes.ok) {
            const refreshData = await refreshRes.json();
            const newAccessToken = refreshData.data?.accessToken;
            if (newAccessToken) {
              setUser((prev) => ({
                ...prev,
                isLoggedIn: true,
                accessToken: newAccessToken,
              }));
            } else {
              setUser(null);
            }
          } else {
            // Refresh failed, session expired
            setUser(null);
          }
        }
      } catch (err) {
        console.warn(
          "Session check error (offline or server starting):",
          err.message,
        );
        // Keep optimistic state if offline
      } finally {
        setIsAuthChecking(false);
      }
    };

    validateSession();
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem("agripulse_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("agripulse_user");
    }
  }, [user]);

  const setOtpConfirmation = (result) => {
    setConfirmationResult(result);
  };

  /**
   * Dev-only instant login – bypasses Firebase OTP and Supabase DB.
   * Calls POST /api/auth/dev-login with { phone, name, role }.
   */
  const devLogin = async (phone, name, role = "farmer") => {
    const response = await fetch(`${API_URL}/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, name, role }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Dev login failed");
    }

    setUser({
      ...data.data.user,
      isLoggedIn: true,
      accessToken: data.data.accessToken,
    });

    setIsAuthModalOpen(false);
    return data;
  };

  const verifyOtp = async (otp, phone, name, role = "farmer") => {
    try {
      if (!confirmationResult) {
        throw new Error("OTP session expired. Please request a new OTP.");
      }

      // Verify OTP with Firebase
      const result = await confirmationResult.confirm(otp);

      // Get Firebase ID token
      const firebaseIdToken = await result.user.getIdToken();

      // Try to register first
      let response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ firebaseIdToken, phone, name, role }),
      });

      // If user already exists (409 Conflict), fall back to login
      if (response.status === 409) {
        response = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ firebaseIdToken }),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      // Save logged-in user
      setUser({
        ...data.data.user,
        isLoggedIn: true,
        accessToken: data.data.accessToken,
      });

      setConfirmationResult(null);
      setIsAuthModalOpen(false);

      return data;
    } catch (error) {
      console.error("OTP verification failed:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Firebase logout error:", error);
    }

    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Backend logout error:", err);
    }

    localStorage.removeItem("agripulse_user");
    setUser(null);
    setConfirmationResult(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthChecking,
        isAuthModalOpen,
        setIsAuthModalOpen,
        confirmationResult,
        setOtpConfirmation,
        verifyOtp,
        devLogin,
        logout,
        IS_DEV,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
