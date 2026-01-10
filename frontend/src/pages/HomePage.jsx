import { Link } from "react-router-dom";
import { useAuth } from "@/App";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Github, Instagram, Facebook, MessageCircle, Sparkles, FolderOpen, Star, Coffee, MessagesSquare } from "lucide-react";

const HomePage = () => {
  const { user } = useAuth();

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "hover:text-blue-500" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "hover:text-pink-500" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "hover:text-white" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "hover:text-green-500" },
  ];

  const features = [
    { icon: MessagesSquare, title: "Community Chat", description: "Join chat rooms, DM others, and talk to AI", link: user ? "/chat" : "/auth", color: "text-cyan-400", bg: "bg-cyan-500/10" },
    { icon: FolderOpen, title: "Share Projects", description: "Post your projects and track your progress", link: "/projects", color: "text-indigo-400", bg: "bg-indigo-500/10" },
    { icon: Sparkles, title: "AI Assistant", description: "Generate text, code, and images with AI", link: user ? "/ai" : "/auth", color: "text-purple-400", bg: "bg-purple-500/10" },
    { icon: Star, title: "Leave Reviews", description: "Share your experience and feedback", link: "/reviews", color: "text-amber-400", bg: "bg-amber-500/10" },
    { icon: Coffee, title: "Support Me", description: "Buy me a coffee if you like my work", link: "https://buymeacoffee.com/sujansijapati", external: true, color: "text-pink-400", bg: "bg-pink-500/10" },
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />
      
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 animate-fade-in-up">
            <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center">
              <span className="text-5xl font-bold gradient-text">S</span>
            </div>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 animate-fade-in-up stagger-1">
            Hey, I'm
            <span className="block gradient-text mt-2">Sujan Sijapati</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-8 animate-fade-in-up stagger-2">
            A uni student who loves building things for the web. 
            Currently studying Web Dev & Cyber Security at University of Northampton. 🇬🇧
          </p>

          <div className="flex items-center justify-center gap-4 mb-10 animate-fade-in-up stagger-3">
            {socialLinks.map((social) => (
              <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                className={`w-12 h-12 rounded-xl bg-zinc-800/50 border border-zinc-700 flex items-center justify-center text-zinc-400 ${social.color} hover:border-zinc-600 transition-all hover:scale-110`}>
                <social.icon className="w-5 h-5" />
              </a>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-4">
            <Link to={user ? "/chat" : "/auth"}>
              <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg transition-all hover:scale-105 glow-primary">
                <MessagesSquare className="w-5 h-5 mr-2" />
                Join Chat
              </Button>
            </Link>
            <Link to="/projects">
              <Button variant="outline" size="lg" className="rounded-full border-zinc-700 text-zinc-300 hover:bg-white/5 px-8 py-6 text-lg">
                View Projects <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">What Can You Do Here?</h2>
            <p className="text-zinc-400">Join the community and explore these features</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              feature.external ? (
                <a key={index} href={feature.link} target="_blank" rel="noopener noreferrer">
                  <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover h-full">
                    <CardContent className="p-6">
                      <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4`}>
                        <feature.icon className={`w-6 h-6 ${feature.color}`} />
                      </div>
                      <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                      <p className="text-zinc-400 text-sm">{feature.description}</p>
                    </CardContent>
                  </Card>
                </a>
              ) : (
                <Link key={index} to={feature.link}>
                  <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover h-full">
                    <CardContent className="p-6">
                      <div className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4`}>
                        <feature.icon className={`w-6 h-6 ${feature.color}`} />
                      </div>
                      <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                      <p className="text-zinc-400 text-sm">{feature.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              )
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
