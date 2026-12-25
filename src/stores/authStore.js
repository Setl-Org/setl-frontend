import { create } from "zustand";
import api from "@/lib/api";

function getInitialState() {
  try {
    const token = localStorage.getItem("authToken");
    const userStr = localStorage.getItem("authUser");
    if (token && userStr) {
      return { user: JSON.parse(userStr), isAuthenticated: true };
    }
  } catch {
    // ignore parse errors
  }
  return { user: null, isAuthenticated: false };
}

function persistUser(user) {
  if (user) localStorage.setItem("authUser", JSON.stringify(user));
}

export const useAuthStore = create((set, get) => ({
  ...getInitialState(),
  login: (userData, token) => {
    if (token) localStorage.setItem("authToken", token);
    persistUser(userData);
    set({ user: userData, isAuthenticated: true });
  },
  logout: () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    set({ user: null, isAuthenticated: false });
  },
  refreshProfile: async () => {
    if (!localStorage.getItem("authToken")) return null;
    try {
      const res = await api.get("/profile");
      const user = res.data?.data?.user;
      if (user) {
        persistUser(user);
        set({ user, isAuthenticated: true });
      }
      return user;
    } catch {
      return get().user;
    }
  },
  enableDeveloperMode: async () => {
    const res = await api.post("/profile/developer-mode");
    const user = res.data?.data?.user;
    if (user) {
      persistUser(user);
      set({ user });
    }
    return user;
  },
}));

/**
 * Ends the session when the API no longer accepts the stored token.
 * A 404 on GET /profile means that the user ID in the token does not exist.
 * A reply to an older token does not end a newer session.
 */
api.interceptors.response.use(undefined, (error) => {
  const { config, response } = error;
  const token = localStorage.getItem("authToken");
  const isCurrent = token && config?.headers?.Authorization === `Bearer ${token}`;
  const isDeadSession =
    response?.status === 401 || (response?.status === 404 && config?.method === "get" && config?.url === "/profile");
  if (isCurrent && isDeadSession) useAuthStore.getState().logout();
  return Promise.reject(error);
});
