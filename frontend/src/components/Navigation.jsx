import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/App";
import { useTheme } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Menu, X, Home, User, LogOut, LogIn, Mail, Bell, Search,
  MessageCircle, Sparkles, Users, Settings, Video, Moon, Sun,
  Newspaper, Coffee, Film, MoreHorizontal, Shield
} from "lucide-react";

const Navigation = () => {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleProtectedClick = (path) => {
    if (!user) {
      navigate("/auth", { state: { from: { pathname: path } } });
    } else {
      navigate(path);
    }
  };

  const mainNavItems = [
    { path: "/feed", icon: Home, label: "Feed", protected: true },
    { path: "/friends", icon: Users, label: "Friends", protected: true },
    { path: "/messages", icon: MessageCircle, label: "Messages", protected: true },
    { path: "/reels", icon: Film, label: "Reels", protected: true },
    { path: "/ai", icon: Sparkles, label: "AI", protected: true },
  ];

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 border-b ${theme === "dark" ? "bg-zinc-900/95 border-zinc-800" : "bg-white/95 border-gray-200"} backdrop-blur-lg`}>
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Left: Logo & Search */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link to={user ? "/feed" : "/"} className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                S
              </div>
            </Link>
            
            {user && (
              <div className="hidden md:flex relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Connect"
                  className={`w-60 pl-10 rounded-full ${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-100 border-gray-200"}`}
                />
              </div>
            )}
          </div>

          {/* Center: Main Nav (Facebook-style) */}
          <div className="hidden md:flex items-center justify-center flex-1 max-w-md mx-4">
            {mainNavItems.map((item) => (
              <button
                key={item.path}
                onClick={() => item.protected ? handleProtectedClick(item.path) : navigate(item.path)}
                className={`flex-1 flex items-center justify-center py-3 px-4 rounded-lg mx-0.5 transition-all relative group ${
                  isActive(item.path)
                    ? "text-indigo-500"
                    : theme === "dark" ? "text-zinc-400 hover:bg-zinc-800" : "text-gray-500 hover:bg-gray-100"
                }`}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon className="w-6 h-6" />
                {isActive(item.path) && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />
                )}
                <span className={`absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity ${theme === "dark" ? "bg-zinc-700 text-white" : "bg-gray-800 text-white"}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {/* Public Links for non-logged in users */}
            {!user && (
              <div className="hidden md:flex items-center gap-1">
                <Link to="/">
                  <Button variant="ghost" size="sm" className={isActive("/") && location.pathname === "/" ? "text-indigo-400" : ""}>
                    Home
                  </Button>
                </Link>
                <Link to="/about">
                  <Button variant="ghost" size="sm" className={isActive("/about") ? "text-indigo-400" : ""}>
                    About
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="ghost" size="sm" className={isActive("/contact") ? "text-indigo-400" : ""}>
                    Contact
                  </Button>
                </Link>
              </div>
            )}

            {user && (
              <>
                {/* Notifications */}
                <Button
                  variant="ghost"
                  size="icon"
                  className={`rounded-full ${theme === "dark" ? "bg-zinc-800 hover:bg-zinc-700" : "bg-gray-100 hover:bg-gray-200"}`}
                  onClick={() => handleProtectedClick("/notifications")}
                  data-testid="notifications-btn"
                >
                  <Bell className="w-5 h-5" />
                </Button>
              </>
            )}

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className={`rounded-full ${theme === "dark" ? "bg-zinc-800 hover:bg-zinc-700" : "bg-gray-100 hover:bg-gray-200"}`}
              data-testid="theme-toggle-btn"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>

            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className={`rounded-full ${theme === "dark" ? "bg-zinc-800 hover:bg-zinc-700" : "bg-gray-100 hover:bg-gray-200"}`} data-testid="user-menu-btn">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-sm">
                        {user.name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className={`w-72 ${theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-gray-200"}`}>
                  <Link to={`/profile/${user.id}`}>
                    <DropdownMenuItem className="p-3 cursor-pointer">
                      <Avatar className="w-10 h-10 mr-3">
                        <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                          {user.name?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className={`font-medium ${theme === "dark" ? "text-white" : "text-gray-900"}`}>{user.name}</p>
                        <p className={`text-sm ${theme === "dark" ? "text-zinc-400" : "text-gray-500"}`}>See your profile</p>
                      </div>
                    </DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator className={theme === "dark" ? "bg-zinc-800" : "bg-gray-200"} />
                  
                  <Link to="/settings">
                    <DropdownMenuItem className="cursor-pointer"><Settings className="w-4 h-4 mr-2" />Settings & Privacy</DropdownMenuItem>
                  </Link>
                  
                  {isAdmin && (
                    <Link to="/admin">
                      <DropdownMenuItem className="cursor-pointer text-amber-400">
                        <Shield className="w-4 h-4 mr-2" />Admin Panel
                      </DropdownMenuItem>
                    </Link>
                  )}
                  
                  <DropdownMenuSeparator className={theme === "dark" ? "bg-zinc-800" : "bg-gray-200"} />
                  
                  <DropdownMenuItem onClick={logout} className="text-red-400 cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" />Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth">
                <Button className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white gap-2" data-testid="signin-btn">
                  <LogIn className="w-4 h-4" />Sign In
                </Button>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className={`md:hidden py-4 border-t ${theme === "dark" ? "border-zinc-800" : "border-gray-200"}`}>
            <div className="flex flex-col gap-1">
              {!user && (
                <>
                  <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start"><Home className="w-4 h-4 mr-3" />Home</Button>
                  </Link>
                  <Link to="/about" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start"><User className="w-4 h-4 mr-3" />About</Button>
                  </Link>
                  <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start"><Mail className="w-4 h-4 mr-3" />Contact</Button>
                  </Link>
                </>
              )}
              {mainNavItems.map((item) => (
                <Button
                  key={item.path}
                  variant="ghost"
                  className={`w-full justify-start ${isActive(item.path) ? "text-indigo-400 bg-indigo-500/10" : ""}`}
                  onClick={() => { item.protected ? handleProtectedClick(item.path) : navigate(item.path); setMobileMenuOpen(false); }}
                >
                  <item.icon className="w-4 h-4 mr-3" />{item.label}
                </Button>
              ))}
              {user && (
                <>
                  <Button variant="ghost" className="w-full justify-start" onClick={() => { handleProtectedClick("/notifications"); setMobileMenuOpen(false); }}>
                    <Bell className="w-4 h-4 mr-3" />Notifications
                  </Button>
                  <Link to="/settings" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start"><Settings className="w-4 h-4 mr-3" />Settings</Button>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start text-amber-400"><Shield className="w-4 h-4 mr-3" />Admin</Button>
                    </Link>
                  )}
                  <Button variant="ghost" className="w-full justify-start text-red-400" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                    <LogOut className="w-4 h-4 mr-3" />Log Out
                  </Button>
                </>
              )}
              <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start text-amber-400"><Coffee className="w-4 h-4 mr-3" />Support</Button>
              </a>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
