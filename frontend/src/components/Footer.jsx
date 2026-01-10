import { Link } from "react-router-dom";
import { Heart } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950/50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">S</div>
            <span className="text-lg font-bold text-white">Connect</span>
          </div>
          
          <div className="flex items-center gap-6 text-sm">
            <Link to="/about" className="text-zinc-400 hover:text-white transition-colors">About</Link>
            <Link to="/contact" className="text-zinc-400 hover:text-white transition-colors">Contact</Link>
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:text-amber-300 transition-colors">
              ☕ Support
            </a>
          </div>
          
          <p className="text-zinc-500 text-sm flex items-center gap-1">
            Made with <Heart className="w-4 h-4 text-red-500 fill-red-500" /> by Sujan
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
