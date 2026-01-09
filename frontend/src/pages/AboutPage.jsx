import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, MapPin, Heart, Code, Globe, Coffee } from "lucide-react";

const AboutPage = () => {
  const interests = [
    "Building cool web apps",
    "Learning cyber security",
    "Playing with AI tools",
    "Helping others learn to code",
    "Coffee ☕",
  ];

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <section className="relative pt-32 pb-20 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-indigo-500/10 text-indigo-400 border-indigo-500/30">About Me</Badge>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
              Just a Student
              <span className="block gradient-text">Building Cool Stuff</span>
            </h1>
          </div>

          <Card className="bg-zinc-900/50 border-zinc-800 rounded-3xl overflow-hidden mb-8">
            <CardContent className="p-0">
              <div className="grid grid-cols-1 md:grid-cols-3">
                <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 p-8 flex flex-col items-center justify-center">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-1 mb-4">
                    <div className="w-full h-full rounded-full bg-zinc-900 flex items-center justify-center">
                      <span className="text-4xl font-bold gradient-text">S</span>
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-white">Sujan Sijapati</h2>
                  <p className="text-zinc-400 text-sm">Student & Developer</p>
                </div>

                <div className="md:col-span-2 p-8">
                  <div className="flex items-center gap-2 mb-4">
                    <GraduationCap className="w-5 h-5 text-indigo-400" />
                    <span className="text-white font-medium">Currently Studying</span>
                  </div>
                  
                  <div className="bg-zinc-800/30 rounded-2xl p-5 mb-6">
                    <h3 className="text-white font-medium mb-1">BSc Web Development & Cyber Security</h3>
                    <p className="text-indigo-400 text-sm mb-2">University of Northampton</p>
                    <p className="text-zinc-500 text-sm flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> Northampton, UK 🇬🇧
                    </p>
                  </div>

                  <p className="text-zinc-400 leading-relaxed">
                    Hey! I'm Sujan, a uni student who's passionate about web development and cyber security. 
                    I love building things that live on the internet and learning how to keep them secure. 
                    When I'm not coding, you'll probably find me exploring new tech or grabbing a coffee. ☕
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardContent className="p-8">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Heart className="w-5 h-5 text-pink-400" /> Things I Love
              </h3>
              <div className="flex flex-wrap gap-3">
                {interests.map((interest, index) => (
                  <span key={index} className="px-4 py-2 bg-zinc-800/50 border border-zinc-700 rounded-xl text-zinc-300 text-sm">
                    {interest}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="mt-8 text-center">
            <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 hover:bg-amber-500/20 transition-all text-lg">
              <Coffee className="w-5 h-5" /> Buy Me a Coffee
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutPage;
