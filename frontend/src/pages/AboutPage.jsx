import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  GraduationCap, MapPin, Mail, Code, Shield, Palette, 
  Github, Instagram, Facebook, MessageCircle, Coffee, ArrowRight,
  Globe, Server, Database, Smartphone, Heart, Star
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
    "Traveling",
  ];

  return (
    <div className="min-h-screen bg-[#09090b] dark:bg-[#09090b]">
      <Navigation />

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Profile Picture */}
            <div className="flex-shrink-0">
              <div className="w-52 h-52 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 shadow-2xl shadow-indigo-500/20">
                <img 
                  src="https://customer-assets.emergentagent.com/job_communityweb-2/artifacts/msqb1zfn_IMG_1476.jpeg" 
                  alt="Sujan Sijapati"
                  className="w-full h-full rounded-xl object-cover"
                />
              </div>
            </div>

            {/* Info */}
            <div className="text-center md:text-left flex-1">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <h1 className="text-4xl sm:text-5xl font-extrabold text-white">
                  Sujan Sijapati
                </h1>
                <span className="px-2 py-1 bg-indigo-500/20 text-indigo-400 text-xs font-medium rounded-full border border-indigo-500/30">
                  Founder
                </span>
              </div>
              <p className="text-xl text-indigo-400 mb-4">Web Developer & Cyber Security Enthusiast</p>
              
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

              <p className="text-zinc-400 max-w-xl mb-6 leading-relaxed">
                Hey there! 👋 I'm Sujan, a tech enthusiast from Nepal 🇳🇵 currently pursuing my BSc in Web Development & Cyber Security in the UK. 
                I'm passionate about crafting beautiful web experiences and exploring the depths of cybersecurity. 
                <span className="text-indigo-400 font-medium"> Connect</span> is my vision of bringing people together through technology, 
                combining social networking with cutting-edge AI capabilities. When I'm not coding, you'll find me exploring new places or capturing moments through my lens!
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

      {/* Stats Section */}
      <section className="py-12 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { value: "500+", label: "Users", icon: Heart },
              { value: "1000+", label: "Posts", icon: Star },
              { value: "∞", label: "AI Generations", icon: Code },
              { value: "24/7", label: "Support", icon: MessageCircle },
            ].map((stat, index) => (
              <Card key={index} className="bg-zinc-900/50 border-zinc-800 rounded-2xl text-center">
                <CardContent className="p-6">
                  <stat.icon className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-sm text-zinc-500">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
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
                    Currently diving deep into web development technologies and cybersecurity principles. 
                    Learning to build secure, scalable applications while understanding how to protect them from threats. 
                    The perfect blend of creativity and security!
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
          <h2 className="text-3xl font-bold text-white text-center mb-12">Things I Love</h2>
          
          <div className="flex flex-wrap justify-center gap-3">
            {interests.map((interest, index) => (
              <span
                key={index}
                className="px-5 py-2.5 rounded-full bg-zinc-800/50 border border-zinc-700 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-400 transition-all cursor-default"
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
          <h2 className="text-3xl font-bold text-white mb-4">Let's Build Something Amazing!</h2>
          <p className="text-zinc-400 max-w-lg mx-auto mb-8">
            Whether you have a project idea, want to collaborate, or just want to say hello - 
            I'm always excited to connect with fellow tech enthusiasts!
          </p>
          
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/contact">
              <Button size="lg" className="rounded-full bg-indigo-500 hover:bg-indigo-600 px-8">
                <Mail className="w-5 h-5 mr-2" /> Get in Touch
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
