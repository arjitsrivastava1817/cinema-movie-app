import React, { useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";
import MovieGrid from "../components/MovieGrid";
import { Input } from "../components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import { Search as SearchIcon, User } from "lucide-react";
import { posterUrl } from "../lib/api";

const PLACEHOLDERS = {
  title: "Movie title...",
  actor: "Search actors, directors...",
  keyword: "e.g. time travel, heist...",
};

export default function Search() {
  const [tab, setTab] = useState("title");
  const [q, setQ] = useState("");
  const [movies, setMovies] = useState([]);
  const [people, setPeople] = useState([]);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (query, mode) => {
    if (!query.trim()) { setMovies([]); setPeople([]); return; }
    setLoading(true);
    try {
      if (mode === "title" || mode === "keyword") {
        const r = await api.get("/movies/search", { params: { q: query } });
        setMovies(r.data.results);
      } else if (mode === "actor") {
        const r = await api.get("/movies/search_person", { params: { q: query } });
        setPeople(r.data);
        setMovies([]);
        setSelectedPerson(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(q, tab), 400);
    return () => clearTimeout(t);
  }, [q, tab, search]);

  const loadPersonMovies = async (person) => {
    setSelectedPerson(person);
    setLoading(true);
    try {
      const r = await api.get(`/movies/by_person/${person.id}`);
      setMovies(r.data.results);
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-14 md:py-20">
      <p className="text-xs uppercase tracking-widest opacity-60 mb-2">Find</p>
      <h1 className="text-5xl md:text-6xl font-heading retro-marquee mb-10">Search</h1>

      <Tabs value={tab} onValueChange={(v) => { setTab(v); setMovies([]); setPeople([]); setSelectedPerson(null); }} className="mb-8">
        <TabsList data-testid="search-tabs">
          <TabsTrigger value="title" data-testid="search-tab-title">By Title</TabsTrigger>
          <TabsTrigger value="actor" data-testid="search-tab-actor">By Actor</TabsTrigger>
          <TabsTrigger value="keyword" data-testid="search-tab-keyword">By Keyword</TabsTrigger>
        </TabsList>
        <TabsContent value={tab} />
      </Tabs>

      <div className="relative max-w-2xl mb-10">
        <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={PLACEHOLDERS[tab]}
          className="pl-11 h-12 rounded-full"
          data-testid="search-input"
        />
      </div>

      {tab === "actor" && people.length > 0 && !selectedPerson && (
        <div className="mb-10">
          <h3 className="text-xs uppercase tracking-widest opacity-60 mb-4">Select a person</h3>
          <div className="flex flex-wrap gap-3" data-testid="people-list">
            {people.map((p) => (
              <Button key={p.id} variant="outline" className="rounded-full h-auto py-2 pl-2 pr-4 gap-3" onClick={() => loadPersonMovies(p)} data-testid={`person-${p.id}`}>
                <div className="w-9 h-9 rounded-full overflow-hidden shrink-0" style={{ backgroundColor: "hsl(var(--muted))" }}>
                  {p.profile_path ? (
                    <img src={posterUrl(p.profile_path, "w185")} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 m-auto mt-2 opacity-40" />
                  )}
                </div>
                <span className="text-sm">{p.name}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {selectedPerson && (
        <div className="mb-6 flex items-center gap-3">
          <span className="text-sm opacity-70">Showing movies with:</span>
          <span className="font-semibold">{selectedPerson.name}</span>
          <Button variant="ghost" size="sm" onClick={() => { setSelectedPerson(null); setMovies([]); }} data-testid="clear-person-btn">Clear</Button>
        </div>
      )}

      {(movies.length > 0 || loading) && (
        <MovieGrid movies={movies} loading={loading} />
      )}

      {!loading && q && movies.length === 0 && people.length === 0 && (
        <p className="opacity-60 py-10">No results.</p>
      )}
    </div>
  );
}
