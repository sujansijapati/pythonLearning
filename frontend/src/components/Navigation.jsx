import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
  Menu, X, Home, User, Mail, Star, LogOut, LogIn, Github, Instagram, Facebook, 
  MessageCircle, Sparkles, FolderOpen, Settings, MessagesSquare
} from "lucide-react";

const Navigation = () => {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { path: "/", label: "Home", icon: Home },
    { path: "/about", label: "About", icon: User },
    { path: "/projects", label: "Projects", icon: FolderOpen },
    { path: "/reviews", label: "Reviews", icon: Star },
    { path: "/contact", label: "Contact", icon: Mail },
  ];

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp" },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-heavy border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg transition-transform group-hover:scale-110">
              S
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Sujan Sijapati</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.path} to={link.path}>
                <Button variant="ghost" className={`gap-2 ${isActive(link.path) ? "text-indigo-400 bg-indigo-500/10" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Button>
              </Link>
            ))}
            {user && (
              <>
                <Link to="/chat">
                  <Button variant="ghost" className={`gap-2 ${isActive("/chat") ? "text-indigo-400 bg-indigo-500/10" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                    <MessagesSquare className="w-4 h-4" />
                    Chat
                  </Button>
                </Link>
                <Link to="/ai">
                  <Button variant="ghost" className={`gap-2 ${isActive("/ai") ? "text-indigo-400 bg-indigo-500/10" : "text-zinc-400 hover:text-white hover:bg-white/5"}`}>
                    <Sparkles className="w-4 h-4" />
                    AI
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1 mr-2">
              {socialLinks.map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                  className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-all" title={social.label}>
                  <social.icon className="w-4 h-4" />
                </a>
              ))}
            </div>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 text-zinc-300">
                    <Avatar className="w-7 h-7">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-xs">
                        {user.name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {user.name?.split(" ")[0]}
                    {isAdmin && <span className="text-xs bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded">Admin</span>}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                  <DropdownMenuItem className="text-zinc-400">{user.email}</DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  {isAdmin && (
                    <Link to="/admin">
                      <DropdownMenuItem className="cursor-pointer"><Settings className="w-4 h-4 mr-2" />Admin Panel</DropdownMenuItem>
                    </Link>
                  )}
                  <Link to="/chat">
                    <DropdownMenuItem className="cursor-pointer"><MessagesSquare className="w-4 h-4 mr-2" />Chat Room</DropdownMenuItem>
                  </Link>
                  <Link to="/ai">
                    <DropdownMenuItem className="cursor-pointer"><Sparkles className="w-4 h-4 mr-2" />AI Assistant</DropdownMenuItem>
                  </Link>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  <DropdownMenuItem onClick={logout} className="text-red-400 cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" />Log Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth">
                <Button className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white gap-2">
                  <LogIn className="w-4 h-4" />Sign In
                </Button>
              </Link>
            )}
          </div>

          <Button variant="ghost" size="icon" className="md:hidden text-zinc-400" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pt-4 border-t border-zinc-800">
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link key={link.path} to={link.path} onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className={`w-full justify-start gap-3 ${isActive(link.path) ? "text-indigo-400 bg-indigo-500/10" : "text-zinc-400"}`}>
                    <link.icon className="w-4 h-4" />{link.label}
                  </Button>
                </Link>
              ))}
              {user && (
                <Link to="/ai" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" className="w-full justify-start gap-3 text-zinc-400">
                    <Sparkles className="w-4 h-4" />AI Assistant
                  </Button>
                </Link>
              )}
              <div className="flex items-center gap-2 py-3 border-t border-zinc-800 mt-2">
                {socialLinks.map((social) => (
                  <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                    className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg">
                    <social.icon className="w-5 h-5" />
                  </a>
                ))}
              </div>
              {user ? (
                <Button variant="ghost" onClick={() => { logout(); setMobileMenuOpen(false); }} className="w-full justify-start gap-3 text-red-400">
                  <LogOut className="w-4 h-4" />Log Out
                </Button>
              ) : (
                <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-indigo-500 hover:bg-indigo-600 text-white gap-2">
                    <LogIn className="w-4 h-4" />Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
