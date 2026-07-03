import React from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { posterUrl } from "../lib/api";

const FALLBACK = "https://images.unsplash.com/photo-1572188863110-46d457c9234d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODh8MHwxfHNlYXJjaHwyfHxjaW5lbWF0aWMlMjBtb3ZpZSUyMHBvc3RlcnxlbnwwfHx8fDE3ODMxMTAxMDZ8MA&ixlib=rb-4.1.0&q=85";

export default function MovieCard({ movie, priority = false }) {
  const src = posterUrl(movie.poster_path) || FALLBACK;
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : "";

  return (
    <Link
      to={`/movies/${movie.id}`}
      className="poster-card block group"
      data-testid={`movie-card-${movie.id}`}
    >
      <div
        className="relative overflow-hidden rounded-lg aspect-[2/3]"
        style={{ backgroundColor: "hsl(var(--muted))" }}
      >
        <img
          src={src}
          alt={movie.title}
          loading={priority ? "eager" : "lazy"}
          className="w-full h-full object-cover"
          onError={(e) => { e.currentTarget.src = FALLBACK; }}
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: "hsl(var(--background) / 0.85)", color: "hsl(var(--foreground))" }}>
          <Star className="w-3 h-3 fill-yellow-400 stroke-yellow-400" />
          {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}
        </div>
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="text-sm font-semibold line-clamp-1" style={{ fontFamily: "var(--font-body)" }}>
          {movie.title}
        </h3>
        <p className="text-xs opacity-60">{year}</p>
      </div>
    </Link>
  );
}

export const MovieCardSkeleton = () => (
  <div>
    <div className="skeleton aspect-[2/3] rounded-lg" />
    <div className="skeleton h-4 w-3/4 mt-3 rounded" />
    <div className="skeleton h-3 w-1/4 mt-2 rounded" />
  </div>
);
