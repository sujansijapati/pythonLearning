import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  GraduationCap, MapPin, Mail, Code, Shield, Palette, 
  Github, Instagram, Facebook, MessageCircle, Coffee, ArrowRight,
  Globe, Server, Database, Smartphone
} from "lucide-react";

const AboutPage = () => {
  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "bg-pink-500/10 text-pink-400 border-pink-500/30 hover:bg-pink-500/20" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "bg-zinc-500/10 text-zinc-300 border-zinc-500/30 hover:bg-zinc-500/20" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20" },
  ];

  const skills = [
    { icon: Globe, name: "Web Development", description: "React, Next.js, Tailwind CSS", color: "text-indigo-400", bg: "bg-indigo-500/10" },
    { icon: Server, name: "Backend", description: "Python, FastAPI, Node.js", color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { icon: Database, name: "Databases", description: "MongoDB, PostgreSQL, MySQL", color: "text-amber-400", bg: "bg-amber-500/10" },
    { icon: Shield, name: "Cyber Security", description: "Network Security, Ethical Hacking", color: "text-red-400", bg: "bg-red-500/10" },
    { icon: Smartphone, name: "Mobile Dev", description: "React Native, Flutter basics", color: "text-purple-400", bg: "bg-purple-500/10" },
    { icon: Palette, name: "UI/UX Design", description: "Figma, Adobe XD", color: "text-pink-400", bg: "bg-pink-500/10" },
  ];

  const interests = [
    "Building Web Applications",
    "Open Source Projects",
    "Cyber Security Research",
    "AI & Machine Learning",
    "Gaming & Esports",
    "Photography",
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Profile Picture */}
            <div className="flex-shrink-0">
              <div className="w-48 h-48 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1">
                <div className="w-full h-full rounded-2xl bg-zinc-900 flex items-center justify-center">
                  <span className="text-7xl font-bold gradient-text">S</span>
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="text-center md:text-left flex-1">
              <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-2">
                Sujan Sijapati
              </h1>
              <p className="text-xl text-indigo-400 mb-4">Web Developer & Cyber Security Student</p>
              
              <div className="flex flex-wrap gap-4 justify-center md:justify-start text-zinc-400 mb-6">
                <span className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-indigo-400" />
                  University of Northampton
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-pink-400" />
                  Northampton, UK
                </span>
              </div>

              <p className="text-zinc-400 max-w-xl mb-6">
                Hey! I'm Sujan, a passionate developer currently pursuing BSc in Web Development & Cyber Security. 
                I love creating innovative web applications and exploring the fascinating world of cybersecurity. 
                This platform "Connect" is one of my projects where I combined social networking with AI capabilities.
              </p>

              {/* Social Links */}
              <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${social.color}`}
                  >
                    <social.icon className="w-5 h-5" />
                    {social.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Skills Section */}
      <section className="py-16 px-6 bg-zinc-900/30">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Skills & Expertise</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {skills.map((skill, index) => (
              <Card key={index} className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                <CardContent className="p-6">
                  <div className={`w-12 h-12 rounded-xl ${skill.bg} flex items-center justify-center mb-4`}>
                    <skill.icon className={`w-6 h-6 ${skill.color}`} />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-1">{skill.name}</h3>
                  <p className="text-sm text-zinc-400">{skill.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Education Section */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Education</h2>
          
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardContent className="p-8">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-8 h-8 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">BSc Web Development & Cyber Security</h3>
                  <p className="text-indigo-400 mb-2">University of Northampton, UK</p>
                  <p className="text-zinc-400">
                    Currently studying web development technologies and cybersecurity principles. 
                    Learning to build secure, scalable web applications while understanding potential security threats and mitigation strategies.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Interests Section */}
      <section className="py-16 px-6 bg-zinc-900/30">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Interests</h2>
          
          <div className="flex flex-wrap justify-center gap-3">
            {interests.map((interest, index) => (
              <span
                key={index}
                className="px-5 py-2.5 rounded-full bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-400 transition-all"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Let's Connect!</h2>
          <p className="text-zinc-400 max-w-lg mx-auto mb-8">
            Interested in working together or just want to say hi? 
            Feel free to reach out through any of my social channels or the contact form.
          </p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/contact">
              <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 px-8">
                <Mail className="w-5 h-5 mr-2" /> Contact Me
              </Button>
            </Link>
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer">
              <Button size="lg" variant="outline" className="rounded-full border-amber-500/50 text-amber-400 hover:bg-amber-500/10 px-8">
                <Coffee className="w-5 h-5 mr-2" /> Buy Me a Coffee
              </Button>
            </a>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="rounded-full border-zinc-700 text-zinc-300 px-8">
                Join Connect <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutPage;
