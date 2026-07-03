import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { api } from "../lib/api";

const ThemeContext = createContext(null);

const THEMES = ["cinematic", "minimal", "retro"];
const STORAGE_KEY = "movie_theme";

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    if (typeof window === "undefined") return "cinematic";
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return THEMES.includes(stored) ? stored : "cinematic";
    } catch (error) {
      console.error("Theme storage read error:", error);
      return "cinematic";
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    THEMES.forEach((t) => root.classList.remove(`theme-${t}`));
    root.classList.add(`theme-${theme}`);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      console.error("Theme storage write error:", error);
    }
  }, [theme]);

  const setTheme = useCallback(async (next) => {
    if (!THEMES.includes(next)) return;
    setThemeState(next);
    try {
      await api.post("/user/preferences", { theme: next });
    } catch (error) {
      // User may not be authenticated - preference will only be local
      console.debug("Theme preference not synced to server:", error?.response?.status);
    }
  }, []);

  // Load user's preference on mount if authenticated
  useEffect(() => {
    api.get("/user/preferences")
      .then((r) => {
        if (r.data?.theme && THEMES.includes(r.data.theme)) {
          setThemeState(r.data.theme);
        }
      })
      .catch((error) => {
        console.debug("No server theme preference:", error?.response?.status);
      });
  }, []);

  const value = useMemo(() => ({ theme, setTheme, themes: THEMES }), [theme, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};
