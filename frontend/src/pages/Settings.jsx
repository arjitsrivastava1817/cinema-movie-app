import React from "react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { Check, Film, Sun, Sparkles } from "lucide-react";
import { Button } from "../components/ui/button";

const THEME_META = {
  cinematic: {
    label: "Cinematic Dark",
    description: "Deep blacks, film-noir vibes, dramatic Bebas Neue headlines. For late-night browsing.",
    swatches: ["#0A0A0A", "#E50914", "#FFFFFF"],
    icon: Film,
  },
  minimal: {
    label: "Minimal Light",
    description: "Editorial elegance. Playfair Display headings, generous whitespace, magazine feel.",
    swatches: ["#FFFFFF", "#000000", "#F5F5F5"],
    icon: Sun,
  },
  retro: {
    label: "Retro Marquee",
    description: "70s theater warmth. Righteous headings, sepia paper background, marquee glow.",
    swatches: ["#F4ECD8", "#D9534F", "#2C1E16"],
    icon: Sparkles,
  },
};

export default function Settings() {
  const { theme, setTheme, themes } = useTheme();
  const { user, logout } = useAuth();

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-14 md:py-20">
      <p className="text-xs uppercase tracking-widest opacity-60 mb-2">Preferences</p>
      <h1 className="text-5xl md:text-6xl font-heading retro-marquee mb-12">Settings</h1>

      <section className="mb-14">
        <h2 className="text-2xl md:text-3xl font-heading mb-2">Theme</h2>
        <p className="opacity-60 text-sm mb-8">Choose the visual style that matches your mood.</p>

        <div className="space-y-4" data-testid="theme-options">
          {themes.map((t) => {
            const meta = THEME_META[t];
            const Icon = meta.icon;
            const active = theme === t;
            return (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className="w-full text-left rounded-xl border p-6 transition-all hover:opacity-90"
                style={{
                  borderColor: active ? "hsl(var(--primary))" : "hsl(var(--border))",
                  backgroundColor: active ? "hsl(var(--primary) / 0.05)" : "hsl(var(--card))",
                  borderWidth: active ? "2px" : "1px",
                }}
                data-testid={`theme-option-${t}`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "hsl(var(--muted))" }}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-semibold">{meta.label}</h3>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" }} data-testid={`theme-active-${t}`}>
                          <Check className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-sm opacity-70 mb-3">{meta.description}</p>
                    <div className="flex gap-2">
                      {meta.swatches.map((c) => (
                        <div key={c} className="w-6 h-6 rounded-full border" style={{ backgroundColor: c, borderColor: "hsl(var(--border))" }} />
                      ))}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {user && (
        <section className="border-t pt-10" style={{ borderColor: "hsl(var(--border))" }}>
          <h2 className="text-2xl md:text-3xl font-heading mb-4">Account</h2>
          <div className="rounded-xl p-6" style={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
            <p className="font-medium">{user.name}</p>
            <p className="text-sm opacity-60 mb-5">{user.email}</p>
            <Button variant="outline" onClick={logout} className="rounded-full" data-testid="settings-logout-btn">Sign out</Button>
          </div>
        </section>
      )}
    </div>
  );
}
