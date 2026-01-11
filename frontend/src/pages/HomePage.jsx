import { Link } from "react-router-dom";
import { useAuth } from "@/App";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Users, MessageCircle, Sparkles, Heart, Shield, Github, Instagram, Facebook, Coffee } from "lucide-react";

const HomePage = () => {
  const { user } = useAuth();

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "hover:text-blue-500" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "hover:text-pink-500" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "hover:text-white" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "hover:text-green-500" },
  ];

  const features = [
    { 
      icon: Users, 
      title: "Connect with Friends", 
      description: "Search for people, send friend requests, and build your network",
      color: "text-indigo-400", 
      bg: "bg-indigo-500/10" 
    },
    { 
      icon: MessageCircle, 
      title: "Real-time Messaging", 
      description: "Chat with friends instantly with our messaging system",
      color: "text-emerald-400", 
      bg: "bg-emerald-500/10" 
    },
    { 
      icon: Sparkles, 
      title: "AI Assistant", 
      description: "Generate text, code, images, and videos with no limits",
      color: "text-purple-400", 
      bg: "bg-purple-500/10" 
    },
    { 
      icon: Heart, 
      title: "Share & Engage", 
      description: "Post updates, like and comment on your friends' posts",
      color: "text-pink-400", 
      bg: "bg-pink-500/10" 
    },
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <div className="w-24 h-24 mx-auto mb-8 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 animate-fade-in-up">
            <div className="w-full h-full rounded-2xl bg-zinc-900 flex items-center justify-center">
              <span className="text-4xl font-bold gradient-text">S</span>
            </div>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 animate-fade-in-up stagger-1">
            Connect with
            <span className="block gradient-text mt-2">Your Community</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-8 animate-fade-in-up stagger-2">
            A social platform built by <Link to="/about" className="text-indigo-400 hover:text-indigo-300 font-medium">Sujan Sijapati</Link> where you can connect with friends, share your thoughts, 
            and explore unlimited AI capabilities.
          </p>

          {/* Social Links */}
          <div className="flex items-center justify-center gap-3 mb-10 animate-fade-in-up stagger-3">
            {socialLinks.map((social) => (
              <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                className={`w-11 h-11 rounded-xl bg-zinc-800/50 border border-zinc-700 flex items-center justify-center text-zinc-400 ${social.color} hover:border-zinc-600 transition-all hover:scale-110`}
                title={social.label}>
                <social.icon className="w-5 h-5" />
              </a>
            ))}
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer"
              className="h-11 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 hover:bg-amber-500/20 transition-all hover:scale-105 gap-2"
              title="Buy Me a Coffee">
              <Coffee className="w-5 h-5" /> Support
            </a>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-4">
            {user ? (
              <>
                <Link to="/friends">
                  <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg transition-all hover:scale-105 glow-primary" data-testid="go-to-friends-btn">
                    Go to Friends <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/ai">
                  <Button variant="outline" size="lg" className="rounded-full border-zinc-700 text-zinc-300 hover:bg-white/5 px-8 py-6 text-lg">
                    <Sparkles className="w-5 h-5 mr-2" /> Try AI Assistant
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth">
                  <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg transition-all hover:scale-105 glow-primary" data-testid="get-started-btn">
                    Get Started <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Link to="/about">
                  <Button variant="outline" size="lg" className="rounded-full border-zinc-700 text-zinc-300 hover:bg-white/5 px-8 py-6 text-lg" data-testid="about-founder-btn">
                    About the Founder
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6" id="features">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Everything You Need</h2>
            <p className="text-zinc-400 max-w-lg mx-auto">A complete social experience with powerful AI features at your fingertips</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                <CardContent className="p-8">
                  <div className={`w-14 h-14 rounded-xl ${feature.bg} flex items-center justify-center mb-5`}>
                    <feature.icon className={`w-7 h-7 ${feature.color}`} />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{feature.title}</h3>
                  <p className="text-zinc-400">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Founder Section */}
      <section className="py-24 px-6 bg-zinc-900/30">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="w-40 h-40 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 flex-shrink-0">
              <div className="w-full h-full rounded-2xl bg-zinc-900 flex items-center justify-center">
                <span className="text-6xl font-bold gradient-text">S</span>
              </div>
            </div>
            <div className="text-center md:text-left">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">Meet the Founder</h2>
              <h3 className="text-xl text-indigo-400 mb-4">Sujan Sijapati</h3>
              <p className="text-zinc-400 mb-6">
                A passionate Web Developer & Cyber Security student at the University of Northampton, UK. 
                I love building innovative web applications and exploring the intersection of technology and creativity.
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                <Link to="/about">
                  <Button className="bg-indigo-500 hover:bg-indigo-600 rounded-full">
                    Learn More About Me
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" className="border-zinc-700 text-zinc-300 rounded-full">
                    Get in Touch
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/10 border border-indigo-500/30 rounded-full text-indigo-400 text-sm mb-6">
            <Shield className="w-4 h-4" /> Secure & Private
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready to Join?</h2>
          <p className="text-zinc-400 max-w-lg mx-auto mb-8">
            Create your account in seconds and start connecting with friends. 
            Sign up with Google or email - it's completely free!
          </p>
          {!user && (
            <Link to="/auth">
              <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg">
                Create Your Account <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
