import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api, posterUrl, backdropUrl } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import MovieGrid from "../components/MovieGrid";
import { Star, Clock, Calendar, Bookmark, BookmarkCheck, ArrowLeft, Play } from "lucide-react";

export default function MovieDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [wlBusy, setWlBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    setMovie(null);
    api.get(`/movies/${id}`).then((r) => setMovie(r.data)).finally(() => setLoading(false));
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    if (!user) { setInWatchlist(false); return; }
    api.get(`/watchlist/status/${id}`).then((r) => setInWatchlist(r.data.in_watchlist)).catch(() => {});
  }, [id, user]);

  const toggleWatchlist = async () => {
    if (!user) {
      toast.info("Sign in to save movies to your watchlist.");
      return;
    }
    setWlBusy(true);
    try {
      if (inWatchlist) {
        await api.delete(`/watchlist/${id}`);
        setInWatchlist(false);
        toast.success("Removed from watchlist");
      } else {
        await api.post("/watchlist", {
          movie_id: parseInt(id),
          title: movie.title,
          poster_path: movie.poster_path,
        });
        setInWatchlist(true);
        toast.success("Added to watchlist");
      }
    } catch (e) {
      toast.error("Something went wrong");
    } finally {
      setWlBusy(false);
    }
  };

  if (loading || !movie) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-16">
        <div className="skeleton h-[60vh] rounded-xl" />
      </div>
    );
  }

  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : "";
  const trailer = movie.videos?.find((v) => v.type === "Trailer") || movie.videos?.[0];

  return (
    <div className="min-h-screen pb-20">
      {/* Backdrop hero */}
      <section className="relative h-[70vh] min-h-[500px] w-full overflow-hidden">
        {movie.backdrop_path && (
          <img src={backdropUrl(movie.backdrop_path, "original")} alt={movie.title} className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 hero-gradient" />
        <div className="absolute top-6 left-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} data-testid="back-btn" className="rounded-full backdrop-blur-md" style={{ backgroundColor: "hsl(var(--background) / 0.5)" }}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </div>
      </section>

      {/* Content */}
      <section className="max-w-[1600px] mx-auto px-4 md:px-8 -mt-60 md:-mt-80 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8 md:gap-12">
          <div className="mx-auto md:mx-0 w-[220px] md:w-[280px]">
            <img
              src={posterUrl(movie.poster_path, "w500") || ""}
              alt={movie.title}
              className="w-full aspect-[2/3] object-cover rounded-lg shadow-2xl"
              data-testid="detail-poster"
            />
          </div>
          <div className="space-y-6 pt-4 md:pt-40">
            <div>
              <h1 className="text-4xl md:text-6xl font-heading leading-tight retro-marquee" data-testid="detail-title">
                {movie.title}
              </h1>
              {movie.tagline && <p className="mt-3 italic opacity-70 text-lg">{movie.tagline}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-5 text-sm opacity-90">
              <span className="flex items-center gap-1.5"><Star className="w-4 h-4 fill-yellow-400 stroke-yellow-400" /> {movie.vote_average?.toFixed(1)} <span className="opacity-50">({movie.vote_count})</span></span>
              {year && <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {year}</span>}
              {movie.runtime && <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {movie.runtime}m</span>}
            </div>

            <div className="flex flex-wrap gap-2">
              {movie.genres?.map((g) => (
                <Badge key={g.id} variant="outline" className="rounded-full px-3 py-1" data-testid={`detail-genre-${g.id}`}>
                  {g.name}
                </Badge>
              ))}
            </div>

            {movie.overview && (
              <p className="text-base md:text-lg opacity-85 max-w-3xl leading-relaxed">
                {movie.overview}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={toggleWatchlist} disabled={wlBusy} className="rounded-full px-6" data-testid="watchlist-toggle-btn">
                {inWatchlist ? <><BookmarkCheck className="w-4 h-4 mr-2" /> In Watchlist</> : <><Bookmark className="w-4 h-4 mr-2" /> Add to Watchlist</>}
              </Button>
              {trailer && (
                <Button variant="outline" className="rounded-full px-6" asChild data-testid="trailer-btn">
                  <a href={`https://youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">
                    <Play className="w-4 h-4 mr-2 fill-current" /> Watch Trailer
                  </a>
                </Button>
              )}
            </div>

            {/* Cast */}
            {movie.credits?.cast?.length > 0 && (
              <div className="pt-8">
                <h3 className="text-xs uppercase tracking-widest opacity-60 mb-4">Cast</h3>
                <div className="flex gap-4 overflow-x-auto pb-4" data-testid="cast-list">
                  {movie.credits.cast.map((c) => (
                    <div key={c.id} className="shrink-0 w-24 text-center">
                      <div className="w-24 h-24 rounded-full overflow-hidden mx-auto" style={{ backgroundColor: "hsl(var(--muted))" }}>
                        {c.profile_path ? (
                          <img src={posterUrl(c.profile_path, "w185")} alt={c.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-40 text-2xl">?</div>
                        )}
                      </div>
                      <p className="text-xs mt-2 font-medium line-clamp-2">{c.name}</p>
                      <p className="text-xs opacity-60 line-clamp-1">{c.character}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Keywords */}
            {movie.keywords?.length > 0 && (
              <div>
                <h3 className="text-xs uppercase tracking-widest opacity-60 mb-3">Keywords</h3>
                <div className="flex flex-wrap gap-2">
                  {movie.keywords.map((k) => (
                    <Badge key={k.id} variant="secondary" className="rounded-full text-xs" data-testid={`keyword-${k.id}`}>
                      {k.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Similar */}
        {(movie.recommendations?.length > 0 || movie.similar?.length > 0) && (
          <div className="mt-20">
            <p className="text-xs uppercase tracking-widest opacity-60 mb-2">You may also like</p>
            <h2 className="text-3xl md:text-4xl font-heading mb-8 retro-marquee">Similar Movies</h2>
            <MovieGrid movies={(movie.recommendations?.length ? movie.recommendations : movie.similar).slice(0, 12)} />
          </div>
        )}
      </section>
    </div>
  );
}
