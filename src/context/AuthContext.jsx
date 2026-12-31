import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  getCurrentUser,
  getCurrentUserWithSubscription,
} from "../services/apiAuth";
import { buildApiUrl, API_PATHS } from "../config/api.js";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

const POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes
const AUTH_CHANNEL_NAME = "qnahub_auth";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [quota, setQuota] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(user); // track user without re-triggering effects
  userRef.current = user;
  const channelRef = useRef(null);

  const postAuthEvent = useCallback((payload) => {
    try {
      channelRef.current?.postMessage(payload);
    } catch (err) {
      console.error("Failed to broadcast auth event:", err);
    }
  }, []);

  // Clears only this tab's React state without calling /auth/logout,
  // so another tab's newer authToken cookie is not wiped out.
  const clearLocalSession = useCallback((message) => {
    userRef.current = null;
    setUser(null);
    setSubscription(null);
    setQuota(null);
    if (message) {
      toast.error(message);
    }
  }, []);

  const logout = useCallback(
    async (showMessage = false) => {
      try {
        await fetch(buildApiUrl(`${API_PATHS.AUTH}/logout`), {
          method: "POST",
          credentials: "include",
        });
      } catch (err) {
        console.error(err);
      }
      clearLocalSession(
        showMessage ? "Your account has been deleted or deactivated" : null,
      );
      postAuthEvent({ type: "AUTH_LOGOUT" });
    },
    [clearLocalSession, postAuthEvent],
  ); // stable reference, won't re-trigger effects

  // Check auth on app load
  useEffect(() => {
    const initAuth = async () => {
      try {
        const data = await getCurrentUserWithSubscription();
        const currentUser = data?.user;
        if (
          currentUser &&
          (currentUser.is_deleted === 1 || currentUser.status === 0)
        ) {
          await logout(true);
          return;
        }
        setUser(currentUser || null);
        setSubscription(data?.subscription || null);
        setQuota(data?.quota || null);
      } catch (err) {
        setUser(null);
        setSubscription(null);
        setQuota(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, [logout]); // logout is stable, so this still runs once

  // Cross-tab session sync via BroadcastChannel + visibility check
  useEffect(() => {
    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      channelRef.current = channel;
      channel.onmessage = (event) => {
        const { type, userId } = event.data || {};
        if (!userRef.current) return;

        if (type === "AUTH_LOGIN" && userId && userId !== userRef.current.id) {
          clearLocalSession(
            "Another account signed in on another tab. You have been signed out.",
          );
        } else if (type === "AUTH_LOGOUT") {
          clearLocalSession("You have been signed out in another tab.");
        }
      };
    }

    const handleVisibilityChange = async () => {
      if (document.visibilityState !== "visible" || !userRef.current) return;
      try {
        const data = await getCurrentUser();
        const currentUser = data?.user;
        if (!currentUser) {
          clearLocalSession("Your session ended in another tab.");
        } else if (currentUser.id !== userRef.current.id) {
          clearLocalSession(
            "Another account signed in on another tab. You have been signed out.",
          );
        }
      } catch (err) {
        console.error("Visibility auth check failed:", err);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (channel) {
        channel.close();
        channelRef.current = null;
      }
    };
  }, [clearLocalSession]);

  // Polling — only acts while logged in, at a sane interval
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!userRef.current) return;

      try {
        const data = await getCurrentUser();
        const currentUser = data?.user;
        if (!currentUser) {
          clearLocalSession("Your session ended. Please log in again.");
        } else if (currentUser.id !== userRef.current.id) {
          clearLocalSession(
            "Another account signed in on another tab. You have been signed out.",
          );
        } else if (currentUser.is_deleted === 1 || currentUser.status === 0) {
          await logout(true);
        }
      } catch (err) {
        // Don't auto-logout on network errors / 429s — just log it
        console.error("Auth polling failed:", err);
      }
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [clearLocalSession, logout]); // stable refs, so the interval never restarts

  const login = useCallback(
    async ({ user: nextUser }) => {
      const prevUserId = userRef.current?.id;
      userRef.current = nextUser;
      setUser(nextUser);
      if (nextUser?.id && nextUser.id !== prevUserId) {
        postAuthEvent({ type: "AUTH_LOGIN", userId: nextUser.id });
        try {
          const data = await getCurrentUserWithSubscription();
          if (data?.user) {
            userRef.current = data.user;
            setUser(data.user);
          }
          setSubscription(data?.subscription || null);
          setQuota(data?.quota || null);
        } catch (err) {
          console.error("Failed to load user session details on login:", err);
        }
      }
    },
    [postAuthEvent],
  );

  const refreshQuota = useCallback(async () => {
    if (!userRef.current) return;
    try {
      const data = await getCurrentUserWithSubscription();
      setSubscription(data?.subscription || null);
      setQuota(data?.quota || null);
    } catch (err) {
      console.error("Failed to refresh quota:", err);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!userRef.current) return;
    try {
      const data = await getCurrentUserWithSubscription();
      setUser(data?.user || null);
      setSubscription(data?.subscription || null);
      setQuota(data?.quota || null);
    } catch (err) {
      console.error("Failed to refresh user:", err);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        subscription,
        quota,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
        refreshQuota,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
