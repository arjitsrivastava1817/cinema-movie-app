import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Film, Search, Bookmark, Settings as SettingsIcon, LogOut, User as UserIcon } from "lucide-react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import LoginDialog from "./LoginDialog";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);

  const themeLabel = {
    cinematic: "CINEMA",
    minimal: "Cinéma",
    retro: "SHOWTIME",
  }[theme];

  return (
    <>
      <header
        className="sticky top-0 z-40 backdrop-blur-xl border-b"
        style={{ backgroundColor: "hsl(var(--background) / 0.85)", borderColor: "hsl(var(--border))" }}
        data-testid="main-navbar"
      >
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-4 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 shrink-0" data-testid="nav-logo">
            <Film className="w-6 h-6" style={{ color: "hsl(var(--primary))" }} />
            <span className="font-heading text-2xl md:text-3xl retro-marquee tracking-wide">
              {themeLabel}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm ml-4">
            <Link to="/" className="hover:opacity-70 transition-opacity" data-testid="nav-home">Discover</Link>
            <Link to="/search" className="hover:opacity-70 transition-opacity" data-testid="nav-search">Search</Link>
            {user && (
              <Link to="/watchlist" className="hover:opacity-70 transition-opacity" data-testid="nav-watchlist">
                Watchlist
              </Link>
            )}
          </nav>

          <div className="flex-1" />

          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/search")}
            data-testid="nav-search-btn"
            className="md:hidden"
          >
            <Search className="w-5 h-5" />
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full hover:opacity-80 transition-opacity" data-testid="user-menu-trigger">
                  <Avatar className="w-9 h-9 border" style={{ borderColor: "hsl(var(--border))" }}>
                    <AvatarImage src={user.picture} alt={user.name} />
                    <AvatarFallback>{user.name?.[0]?.toUpperCase() || "U"}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="font-medium truncate">{user.name}</div>
                  <div className="text-xs opacity-60 truncate">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/watchlist")} data-testid="menu-watchlist">
                  <Bookmark className="w-4 h-4 mr-2" /> Watchlist
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/settings")} data-testid="menu-settings">
                  <SettingsIcon className="w-4 h-4 mr-2" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { logout(); navigate("/"); }} data-testid="menu-logout">
                  <LogOut className="w-4 h-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={() => setLoginOpen(true)} data-testid="nav-login-btn" className="rounded-full">
              <UserIcon className="w-4 h-4 mr-2" /> Sign in
            </Button>
          )}
        </div>
      </header>
      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </>
  );
}
