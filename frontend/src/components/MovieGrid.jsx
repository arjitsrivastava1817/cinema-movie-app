import React from "react";
import MovieCard, { MovieCardSkeleton } from "./MovieCard";

export default function MovieGrid({ movies, loading, skeletonCount = 12 }) {
  if (loading && (!movies || movies.length === 0)) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5 md:gap-7">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <MovieCardSkeleton key={`skeleton-${i}`} />
        ))}
      </div>
    );
  }

  if (!movies || movies.length === 0) {
    return (
      <div className="text-center py-24 opacity-60">
        <p className="text-lg">No movies found.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5 md:gap-7" data-testid="movie-grid">
      {movies.map((m, i) => (
        <MovieCard key={m.id} movie={m} priority={i < 6} />
      ))}
    </div>
  );
}
