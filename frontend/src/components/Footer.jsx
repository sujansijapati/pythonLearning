import { Link } from "react-router-dom";
import { Github, Instagram, Facebook, MessageCircle, Mail, MapPin, Heart } from "lucide-react";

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
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                S
              </div>
              <span className="text-xl font-bold text-white">Sujan Sijapati</span>
            </div>
            <p className="text-zinc-400 text-sm max-w-md mb-4">
              BSc Web Development & Cyber Security student at University of Northampton. 
              Passionate about building secure, beautiful web experiences.
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-xl bg-zinc-800/50 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-indigo-500/20 transition-all"
                  title={social.label}
                >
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
                { path: "/about", label: "About" },
                { path: "/reviews", label: "Reviews" },
                { path: "/contact", label: "Contact" },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-zinc-400 hover:text-indigo-400 transition-colors text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-white font-semibold mb-4">Contact</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-zinc-400 text-sm">
                <Mail className="w-4 h-4 text-indigo-400" />
                <a href="mailto:info.sujansijapati@gmail.com" className="hover:text-white">
                  info.sujansijapati@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-3 text-zinc-400 text-sm">
                <MessageCircle className="w-4 h-4 text-green-400" />
                <a href="https://wa.me/447570503962" target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  +44 7570 503962
                </a>
              </li>
              <li className="flex items-start gap-3 text-zinc-400 text-sm">
                <MapPin className="w-4 h-4 text-pink-400 mt-0.5" />
                <span>Northampton, NN1 4DX<br />United Kingdom</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-zinc-800 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-zinc-500 text-sm">
            © {new Date().getFullYear()} Sujan Sijapati. All rights reserved.
          </p>
          <p className="text-zinc-500 text-sm flex items-center gap-1">
            Made with <Heart className="w-4 h-4 text-red-500 fill-red-500" /> in Northampton
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
