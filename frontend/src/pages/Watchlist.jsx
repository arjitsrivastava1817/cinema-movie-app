import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import MovieGrid from "../components/MovieGrid";
import { Bookmark } from "lucide-react";
import { Button } from "../components/ui/button";
import { useNavigate } from "react-router-dom";

export default function Watchlist() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    api.get("/watchlist").then((r) => {
      setItems(r.data.map((i) => ({
        id: i.movie_id,
        title: i.title,
        poster_path: i.poster_path,
      })));
    }).finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  if (!authLoading && !user) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-32 text-center" data-testid="watchlist-login-prompt">
        <Bookmark className="w-14 h-14 mx-auto mb-6 opacity-40" />
        <h1 className="text-4xl md:text-5xl font-heading retro-marquee mb-4">Your Watchlist</h1>
        <p className="opacity-60 mb-8 max-w-md mx-auto">Sign in to save movies and build your personal collection.</p>
        <Button onClick={handleLogin} className="rounded-full px-6" data-testid="watchlist-login-btn">Sign in with Google</Button>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-14 md:py-20">
      <p className="text-xs uppercase tracking-widest opacity-60 mb-2">Saved</p>
      <h1 className="text-5xl md:text-6xl font-heading retro-marquee mb-10">My Watchlist</h1>
      {!loading && items.length === 0 ? (
        <div className="text-center py-24 opacity-70">
          <p className="mb-6">Your watchlist is empty.</p>
          <Button onClick={() => navigate("/")} className="rounded-full" data-testid="watchlist-browse-btn">Browse Movies</Button>
        </div>
      ) : (
        <MovieGrid movies={items} loading={loading} />
      )}
    </div>
  );
}
