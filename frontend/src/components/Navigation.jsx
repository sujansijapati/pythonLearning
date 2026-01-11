import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/App";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Menu, X, Home, User, LogOut, LogIn, Mail, Bell,
  MessageCircle, Sparkles, Users, Settings, Coffee, Shield, FolderKanban, Info
} from "lucide-react";

const Navigation = () => {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleProtectedClick = (path) => {
    if (!user) {
      navigate("/auth", { state: { from: { pathname: path } } });
    } else {
      navigate(path);
    }
  };

  const mainNavItems = user ? [
    { path: "/friends", icon: Users, label: "Friends" },
    { path: "/messages", icon: MessageCircle, label: "Messages" },
    { path: "/notifications", icon: Bell, label: "Notifications" },
    { path: "/projects", icon: FolderKanban, label: "Projects" },
    { path: "/ai", icon: Sparkles, label: "AI Studio" },
  ] : [];

  const publicLinks = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/about", icon: Info, label: "About" },
    { path: "/contact", icon: Mail, label: "Contact" },
  ];

  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0f]/95 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={user ? "/friends" : "/"} className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-violet-500/30 group-hover:shadow-violet-500/50 transition-all">
              N
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-violet-400 to-purple-400 bg-clip-text text-transparent">Nexus</span>
          </Link>

          {/* Center Nav */}
          <div className="hidden md:flex items-center justify-center flex-1 max-w-xl mx-8">
            {/* Public links always visible */}
            {publicLinks.map((item) => (
              <Link key={item.path} to={item.path}>
                <Button
                  variant="ghost"
                  className={`mx-1 ${isActive(item.path) ? "text-violet-400 bg-violet-500/10" : "text-white/60 hover:text-white hover:bg-white/5"}`}
                >
                  <item.icon className="w-4 h-4 mr-2" />
                  {item.label}
                </Button>
              </Link>
            ))}
            
            {/* Divider if logged in */}
            {user && <div className="w-px h-6 bg-white/10 mx-2" />}
            
            {/* Protected links */}
            {mainNavItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleProtectedClick(item.path)}
                className={`flex items-center px-3 py-2 rounded-lg mx-0.5 transition-all ${
                  isActive(item.path)
                    ? "text-violet-400 bg-violet-500/10"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
              >
                <item.icon className="w-5 h-5" />
              </button>
            ))}
          </div>

          {/* Right */}
          <div className="flex items-center gap-3">
            {/* Support Link */}
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer" className="hidden md:flex">
              <Button variant="ghost" size="sm" className="text-amber-400 hover:text-amber-300 hover:bg-amber-500/10">
                <Coffee className="w-4 h-4 mr-2" /> Support
              </Button>
            </a>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2" data-testid="user-menu-btn">
                    <Avatar className="w-8 h-8 ring-2 ring-violet-500/50">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-violet-500/20 text-violet-400 text-sm">
                        {user.name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 bg-[#12121a] border-white/10">
                  <div className="p-3 border-b border-white/5">
                    <p className="font-medium text-white">{user.name}</p>
                    <p className="text-sm text-white/50">{user.email}</p>
                    {isAdmin && <span className="inline-block mt-1 text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded">Admin</span>}
                  </div>
                  <Link to={`/profile/${user.id}`}>
                    <DropdownMenuItem className="cursor-pointer text-white/80 hover:text-white focus:text-white focus:bg-white/5">
                      <User className="w-4 h-4 mr-2" />My Profile
                    </DropdownMenuItem>
                  </Link>
                  <Link to="/settings">
                    <DropdownMenuItem className="cursor-pointer text-white/80 hover:text-white focus:text-white focus:bg-white/5">
                      <Settings className="w-4 h-4 mr-2" />Settings
                    </DropdownMenuItem>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin">
                      <DropdownMenuItem className="cursor-pointer text-amber-400 focus:text-amber-400 focus:bg-amber-500/10">
                        <Shield className="w-4 h-4 mr-2" />Admin Panel
                      </DropdownMenuItem>
                    </Link>
                  )}
                  <DropdownMenuSeparator className="bg-white/5" />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-400 focus:text-red-400 focus:bg-red-500/10">
                    <LogOut className="w-4 h-4 mr-2" />Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth">
                <Button className="rounded-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-lg shadow-violet-500/30" data-testid="signin-btn">
                  <LogIn className="w-4 h-4 mr-2" />Sign In
                </Button>
              </Link>
            )}

            {/* Mobile Menu */}
            <Button variant="ghost" size="icon" className="md:hidden text-white/60" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-white/5">
            <div className="flex flex-col gap-1">
              {publicLinks.map((item) => (
                <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className={`w-full justify-start ${isActive(item.path) ? "text-violet-400 bg-violet-500/10" : "text-white/60"}`}>
                    <item.icon className="w-4 h-4 mr-3" />{item.label}
                  </Button>
                </Link>
              ))}
              {mainNavItems.map((item) => (
                <Button
                  key={item.path}
                  variant="ghost"
                  className={`w-full justify-start ${isActive(item.path) ? "text-violet-400 bg-violet-500/10" : "text-white/60"}`}
                  onClick={() => { handleProtectedClick(item.path); setMobileMenuOpen(false); }}
                >
                  <item.icon className="w-4 h-4 mr-3" />{item.label}
                </Button>
              ))}
              <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start text-amber-400">
                  <Coffee className="w-4 h-4 mr-3" />Support Me
                </Button>
              </a>
              {user && (
                <>
                  <Link to="/settings" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-white/60">
                      <Settings className="w-4 h-4 mr-3" />Settings
                    </Button>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start text-amber-400">
                        <Shield className="w-4 h-4 mr-3" />Admin Panel
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" className="w-full justify-start text-red-400" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                    <LogOut className="w-4 h-4 mr-3" />Log Out
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
