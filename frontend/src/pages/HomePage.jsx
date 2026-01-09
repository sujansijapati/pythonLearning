import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowRight, 
  Code, 
  Shield, 
  Globe,
  Github,
  Instagram,
  Facebook,
  MessageCircle,
  Mail,
  GraduationCap,
  Star
} from "lucide-react";

const HomePage = () => {
  const skills = [
    { icon: Code, title: "Web Development", description: "Building modern, responsive websites with latest technologies" },
    { icon: Shield, title: "Cyber Security", description: "Implementing secure practices and protecting digital assets" },
    { icon: Globe, title: "Full Stack", description: "End-to-end development from frontend to backend systems" },
  ];

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "hover:text-blue-500" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "hover:text-pink-500" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "hover:text-white" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "hover:text-green-500" },
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[150px]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {/* Avatar */}
          <div className="w-32 h-32 mx-auto mb-8 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 animate-fade-in-up">
            <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center">
              <span className="text-5xl font-bold gradient-text">S</span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-6 animate-fade-in-up">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <span className="text-sm text-zinc-400">BSc Web Development & Cyber Security</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 animate-fade-in-up stagger-1">
            Hi, I'm
            <span className="block gradient-text mt-2">Sujan Sijapati</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-8 animate-fade-in-up stagger-2">
            A passionate university student at University of Northampton, 
            specializing in creating secure and beautiful web experiences.
          </p>

          {/* Social Links */}
          <div className="flex items-center justify-center gap-4 mb-10 animate-fade-in-up stagger-3">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`social-${social.label.toLowerCase()}`}
                className={`w-12 h-12 rounded-xl bg-zinc-800/50 border border-zinc-700 flex items-center justify-center text-zinc-400 ${social.color} hover:border-zinc-600 transition-all hover:scale-110`}
                title={social.label}
              >
                <social.icon className="w-5 h-5" />
              </a>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-4">
            <Link to="/contact">
              <Button
                data-testid="hero-contact-btn"
                size="lg"
                className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg transition-all hover:scale-105 glow-primary"
              >
                <Mail className="w-5 h-5 mr-2" />
                Get In Touch
              </Button>
            </Link>
            <Link to="/about">
              <Button
                data-testid="hero-about-btn"
                variant="outline"
                size="lg"
                className="rounded-full border-zinc-700 text-zinc-300 hover:bg-white/5 px-8 py-6 text-lg"
              >
                Learn More
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Skills Section */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">What I Do</h2>
            <p className="text-zinc-400 max-w-xl mx-auto">
              Currently studying and building skills in web development and cyber security.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {skills.map((skill, index) => (
              <Card
                key={index}
                data-testid={`skill-card-${index}`}
                className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover group"
              >
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <skill.icon className="w-7 h-7 text-indigo-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{skill.title}</h3>
                  <p className="text-zinc-400">{skill.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 border-white/10 rounded-3xl overflow-hidden">
            <CardContent className="p-12 text-center relative">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-transparent to-purple-500/5" />
              <div className="relative z-10">
                <Star className="w-12 h-12 text-amber-400 mx-auto mb-6" />
                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                  Want to Share Your Experience?
                </h2>
                <p className="text-zinc-400 mb-8 max-w-lg mx-auto">
                  If you've worked with me or know me, I'd love to hear your feedback!
                </p>
                <Link to="/reviews">
                  <Button
                    data-testid="cta-reviews-btn"
                    size="lg"
                    className="rounded-full bg-white text-zinc-900 hover:bg-zinc-100 px-8 py-6 text-lg font-semibold transition-all hover:scale-105"
                  >
                    Leave a Review
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
