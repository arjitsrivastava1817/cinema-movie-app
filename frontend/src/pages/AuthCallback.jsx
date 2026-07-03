import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Film } from "lucide-react";

export default function AuthCallback() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = window.location.hash;
    const match = hash.match(/session_id=([^&]+)/);
    if (!match) {
      navigate("/", { replace: true });
      return;
    }
    const sessionId = match[1];

    api.post("/auth/session", { session_id: sessionId })
      .then((r) => {
        setUser(r.data);
        // Clear hash
        window.history.replaceState(null, "", window.location.pathname);
        navigate("/", { replace: true, state: { user: r.data } });
      })
      .catch((error) => {
        console.error("Auth callback error:", error);
        navigate("/", { replace: true });
      });
  }, [navigate, setUser]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" data-testid="auth-callback">
      <Film className="w-10 h-10 animate-pulse" style={{ color: "hsl(var(--primary))" }} />
      <p className="opacity-70">Signing you in…</p>
    </div>
  );
}
