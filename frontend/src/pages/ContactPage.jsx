import { useState } from "react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiClient } from "@/App";
import { toast } from "sonner";
import { Send, Loader2, CheckCircle, Github, Instagram, Facebook, MessageCircle, MapPin } from "lucide-react";

const ContactPage = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", subject: "", message: "" });

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "hover:bg-blue-500/20 hover:text-blue-400" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "hover:bg-pink-500/20 hover:text-pink-400" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "hover:bg-white/10 hover:text-white" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "hover:bg-green-500/20 hover:text-green-400" },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/contact", formData);
      setSent(true);
      toast.success("Message sent!");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <section className="relative pt-32 pb-12 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <Badge className="mb-4 bg-indigo-500/10 text-indigo-400 border-indigo-500/30">Get In Touch</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            Let's Connect
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Have a question or want to work together? Send me a message!
          </p>
        </div>
      </section>

      <section className="py-12 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardContent className="p-8">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <Send className="w-5 h-5 text-indigo-400" /> Send a Message
                </h2>

                {sent ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">Message Sent!</h3>
                    <p className="text-zinc-400 mb-4">I'll get back to you soon.</p>
                    <Button onClick={() => setSent(false)} variant="outline" className="border-zinc-700">Send Another</Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-zinc-300">Name</Label>
                        <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Your name" className="bg-zinc-900/50 border-zinc-800" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-zinc-300">Email</Label>
                        <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="you@example.com" className="bg-zinc-900/50 border-zinc-800" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">Subject</Label>
                      <Input value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="What's this about?" className="bg-zinc-900/50 border-zinc-800" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">Message</Label>
                      <Textarea value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Your message..." className="bg-zinc-900/50 border-zinc-800 min-h-[120px]" />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 py-5">
                      {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                      Send Message
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-6">
                  <h3 className="text-white font-semibold mb-4">Connect on Social Media</h3>
                  <div className="flex items-center gap-3">
                    {socialLinks.map((social) => (
                      <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer"
                        className={`w-12 h-12 rounded-xl bg-zinc-800/50 flex items-center justify-center text-zinc-400 transition-all ${social.color}`}>
                        <social.icon className="w-5 h-5" />
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-4 border-b border-zinc-800">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-pink-400" /> Location
                    </h3>
                    <p className="text-zinc-400 text-sm mt-1">Northampton, NN1 4DX, UK</p>
                  </div>
                  <div className="aspect-video">
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2442.5!2d-0.9012!3d52.2405!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sNorthampton!5e0!3m2!1sen!2suk!4v1234567890"
                      width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy"
                      className="grayscale contrast-125 opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ContactPage;
