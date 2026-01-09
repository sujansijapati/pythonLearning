import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GraduationCap, 
  MapPin, 
  Code, 
  Shield, 
  Globe,
  Database,
  Terminal,
  Palette,
  Server,
  Lock,
  Cpu,
  Wifi
} from "lucide-react";

const AboutPage = () => {
  const education = {
    degree: "BSc Web Development & Cyber Security",
    university: "University of Northampton",
    location: "Northampton, UK",
    status: "Currently Studying"
  };

  const skills = [
    { name: "HTML/CSS", icon: Code, category: "Frontend" },
    { name: "JavaScript", icon: Terminal, category: "Frontend" },
    { name: "React", icon: Globe, category: "Frontend" },
    { name: "Python", icon: Terminal, category: "Backend" },
    { name: "Node.js", icon: Server, category: "Backend" },
    { name: "MongoDB", icon: Database, category: "Database" },
    { name: "Network Security", icon: Shield, category: "Security" },
    { name: "Ethical Hacking", icon: Lock, category: "Security" },
    { name: "Cryptography", icon: Cpu, category: "Security" },
    { name: "UI/UX Design", icon: Palette, category: "Design" },
    { name: "API Development", icon: Server, category: "Backend" },
    { name: "Wireless Security", icon: Wifi, category: "Security" },
  ];

  const interests = [
    "Building secure web applications",
    "Learning new technologies",
    "Open source contributions",
    "Cyber security research",
    "Problem solving",
    "Continuous learning"
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-indigo-500/10 text-indigo-400 border-indigo-500/30">
              About Me
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
              Passionate About
              <span className="block gradient-text">Technology & Security</span>
            </h1>
          </div>

          {/* Profile Card */}
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-3xl overflow-hidden mb-12">
            <CardContent className="p-0">
              <div className="grid grid-cols-1 md:grid-cols-3">
                {/* Avatar Section */}
                <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-8 flex flex-col items-center justify-center">
                  <div className="w-40 h-40 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 mb-6">
                    <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center">
                      <span className="text-6xl font-bold gradient-text">S</span>
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-1">Sujan Sijapati</h2>
                  <p className="text-zinc-400 text-sm">Web Developer & Security Enthusiast</p>
                </div>

                {/* Info Section */}
                <div className="md:col-span-2 p-8">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-indigo-400" />
                    Education
                  </h3>
                  
                  <div className="bg-zinc-800/30 rounded-2xl p-6 mb-6">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="text-white font-medium">{education.degree}</h4>
                      <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
                        {education.status}
                      </Badge>
                    </div>
                    <p className="text-indigo-400 mb-2">{education.university}</p>
                    <p className="text-zinc-500 text-sm flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {education.location}
                    </p>
                  </div>

                  <p className="text-zinc-400 leading-relaxed">
                    I'm a dedicated university student with a passion for creating secure and 
                    beautiful web experiences. My studies combine the creative aspects of web 
                    development with the critical thinking required for cyber security. I believe 
                    in building applications that are not only functional and aesthetically 
                    pleasing but also secure and reliable.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Skills Section */}
      <section className="py-20 px-6 bg-zinc-900/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Skills & Technologies</h2>
            <p className="text-zinc-400">Technologies and tools I'm learning and working with</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {skills.map((skill, index) => (
              <Card
                key={index}
                data-testid={`skill-${skill.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                className="bg-zinc-900/50 border-zinc-800 rounded-xl card-hover group"
              >
                <CardContent className="p-4 text-center">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                    <skill.icon className="w-5 h-5 text-indigo-400" />
                  </div>
                  <p className="text-sm font-medium text-white mb-1">{skill.name}</p>
                  <p className="text-xs text-zinc-500">{skill.category}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interests Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">What Drives Me</h2>
            <p className="text-zinc-400">My interests and motivations</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {interests.map((interest, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl"
              >
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-zinc-300">{interest}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutPage;
