import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
const AuthContext = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("th_user") || "null"),
  );
  useEffect(() => {
    if (!localStorage.getItem("th_token")) return;
    api("/auth/me")
      .then((current) => {
        localStorage.setItem("th_user", JSON.stringify(current));
        setUser(current);
      })
      .catch(() => {
        localStorage.removeItem("th_token");
        localStorage.removeItem("th_user");
        setUser(null);
      });
  }, []);
  const login = async (email, password) => {
    const d = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("th_token", d.token);
    localStorage.setItem("th_user", JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  };
  const register = async (payload) => {
    const d = await api("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    localStorage.setItem("th_token", d.token);
    localStorage.setItem("th_user", JSON.stringify(d.user));
    setUser(d.user);
  };
  const logout = () => {
    localStorage.removeItem("th_token");
    localStorage.removeItem("th_user");
    setUser(null);
  };
  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
