import React from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { toast } from "sonner";
import { Film } from "lucide-react";

/*
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 * Uses native Google OAuth (ID token flow) via @react-oauth/google.
 * Client ID is loaded from REACT_APP_GOOGLE_CLIENT_ID env var.
 */
export default function LoginDialog({ open, onOpenChange }) {
  const { setUser } = useAuth();
  const { theme } = useTheme();

  const handleSuccess = async (credentialResponse) => {
    try {
      const r = await api.post("/auth/google", { credential: credentialResponse.credential });
      setUser(r.data);
      toast.success(`Welcome, ${r.data.name}`);
      onOpenChange(false);
    } catch (err) {
      console.error("Google auth error:", err);
      toast.error("Sign in failed. Please try again.");
    }
  };

  const handleError = () => {
    toast.error("Google sign in was cancelled.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="login-dialog">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-2" style={{ backgroundColor: "hsl(var(--primary) / 0.1)" }}>
            <Film className="w-6 h-6" style={{ color: "hsl(var(--primary))" }} />
          </div>
          <DialogTitle className="text-3xl font-heading text-center retro-marquee">
            Welcome to CINEMA
          </DialogTitle>
          <DialogDescription className="text-center pt-1">
            Sign in to save movies to your watchlist and sync preferences across devices.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-6">
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={handleError}
            useOneTap
            theme={theme === "minimal" ? "outline" : "filled_black"}
            shape="pill"
            size="large"
            text="signin_with"
          />
        </div>
        <p className="text-xs opacity-50 text-center pb-2">
          By signing in you agree to our terms of use.
        </p>
      </DialogContent>
    </Dialog>
  );
}
