import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, backdropUrl } from "../lib/api";
import MovieGrid from "../components/MovieGrid";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Play, TrendingUp } from "lucide-react";

const CATEGORIES = [
  { value: "popular", label: "Popular" },
  { value: "top_rated", label: "Top Rated" },
  { value: "now_playing", label: "Now Playing" },
  { value: "upcoming", label: "Upcoming" },
];

export default function Home() {
  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("popular");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [hero, setHero] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/movies/genres").then((r) => setGenres(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { page };
    if (selectedGenre !== "all") {
      params.category = "discover";
      params.genre = selectedGenre;
      params.sort_by = "popularity.desc";
    } else {
      params.category = category;
    }
    api.get("/movies/discover", { params }).then((r) => {
      setMovies(r.data.results);
      setTotalPages(Math.min(r.data.total_pages, 500));
      if (page === 1) {
        const heroCandidate = r.data.results.find((m) => m.backdrop_path);
        if (heroCandidate) setHero(heroCandidate);
      }
    }).finally(() => setLoading(false));
  }, [category, selectedGenre, page]);

  useEffect(() => { setPage(1); }, [category, selectedGenre]);

  return (
    <div className="min-h-screen">
      {/* Hero */}
      {hero && (
        <section className="relative h-[75vh] min-h-[500px] w-full overflow-hidden" data-testid="hero-section">
          <img
            src={backdropUrl(hero.backdrop_path, "original")}
            alt={hero.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 hero-gradient" />
          <div className="absolute inset-0 flex items-end pb-20">
            <div className="max-w-[1600px] mx-auto w-full px-4 md:px-8">
              <div className="max-w-2xl space-y-5">
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest opacity-80">
                  <TrendingUp className="w-3.5 h-3.5" /> Featured
                </div>
                <h1 className="text-5xl md:text-7xl font-heading leading-none retro-marquee">
                  {hero.title}
                </h1>
                <p className="text-base md:text-lg opacity-80 line-clamp-3 max-w-xl">
                  {hero.overview}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    size="lg"
                    onClick={() => navigate(`/movies/${hero.id}`)}
                    data-testid="hero-view-btn"
                    className="rounded-full px-6"
                  >
                    <Play className="w-4 h-4 mr-2 fill-current" /> View Details
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grid section */}
      <section className="max-w-[1600px] mx-auto px-4 md:px-8 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-widest opacity-60 mb-2">Explore</p>
            <h2 className="text-4xl md:text-5xl font-heading retro-marquee">Discover Movies</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={category} onValueChange={setCategory} data-testid="category-select">
              <SelectTrigger className="w-[180px] rounded-full" data-testid="category-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value} data-testid={`category-${c.value}`}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(selectedGenre)} onValueChange={setSelectedGenre} data-testid="genre-select">
              <SelectTrigger className="w-[180px] rounded-full" data-testid="genre-trigger">
                <SelectValue placeholder="Genre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All genres</SelectItem>
                {genres.map((g) => (
                  <SelectItem key={g.id} value={String(g.id)} data-testid={`genre-${g.id}`}>{g.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <MovieGrid movies={movies} loading={loading} />

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-14">
            <Button
              variant="outline"
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              data-testid="prev-page-btn"
              className="rounded-full"
            >
              Previous
            </Button>
            <span className="text-sm opacity-60 min-w-[120px] text-center">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              data-testid="next-page-btn"
              className="rounded-full"
            >
              Next
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
