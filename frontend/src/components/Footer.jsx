import { Link } from "react-router-dom";
import { Heart, Github, Instagram, Facebook, MessageCircle, Coffee } from "lucide-react";

const Footer = () => {
  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp" },
  ];

  return (
    <footer className="border-t border-zinc-800 bg-zinc-950/50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">S</div>
              <span className="text-xl font-bold text-white">Connect</span>
            </div>
            <p className="text-zinc-400 text-sm mb-4 max-w-sm">
              A social platform built by Sujan Sijapati. Connect with friends, share your thoughts, and explore unlimited AI capabilities.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                  className="w-10 h-10 rounded-xl bg-zinc-800/50 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-indigo-500/20 transition-all" title={social.label}>
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              {[
                { path: "/", label: "Home" }, 
                { path: "/about", label: "About Sujan" }, 
                { path: "/contact", label: "Contact" },
                { path: "/auth", label: "Sign Up" }
              ].map((link) => (
                <li key={link.path}>
                  <Link to={link.path} className="text-zinc-400 hover:text-indigo-400 transition-colors text-sm">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-white font-semibold mb-4">Support</h4>
            <p className="text-zinc-400 text-sm mb-4">
              Like what I'm building? Your support helps keep the projects going!
            </p>
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 hover:bg-amber-500/20 transition-all">
              <Coffee className="w-4 h-4" /> Buy Me a Coffee
            </a>
          </div>
        </div>

        <div className="border-t border-zinc-800 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-zinc-500 text-sm">© {new Date().getFullYear()} Sujan Sijapati. All rights reserved.</p>
          <p className="text-zinc-500 text-sm flex items-center gap-1">Made with <Heart className="w-4 h-4 text-red-500 fill-red-500" /> in Northampton, UK</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
