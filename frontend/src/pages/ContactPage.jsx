import { useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { apiClient } from "@/App";
import { 
  Mail, MapPin, Phone, Send, Loader2, 
  Github, Instagram, Facebook, MessageCircle, Coffee, ExternalLink
} from "lucide-react";

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });
  const [loading, setLoading] = useState(false);

  const contactInfo = [
    { icon: Mail, label: "Email", value: "info.sujansijapati@gmail.com", href: "mailto:info.sujansijapati@gmail.com" },
    { icon: Phone, label: "WhatsApp", value: "+44 7570 503962", href: "https://wa.me/447570503962" },
    { icon: MapPin, label: "Location", value: "Northampton, NN1 4DX, UK", href: null },
  ];

  const socialLinks = [
    { href: "https://facebook.com/sujansijapatii", icon: Facebook, label: "Facebook", color: "bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20" },
    { href: "https://instagram.com/sujansijapati", icon: Instagram, label: "Instagram", color: "bg-pink-500/10 text-pink-400 border-pink-500/30 hover:bg-pink-500/20" },
    { href: "https://github.com/sujansijapati", icon: Github, label: "GitHub", color: "bg-zinc-500/10 text-zinc-300 border-zinc-500/30 hover:bg-zinc-500/20" },
    { href: "https://wa.me/447570503962", icon: MessageCircle, label: "WhatsApp", color: "bg-green-500/10 text-green-400 border-green-500/30 hover:bg-green-500/20" },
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
      toast.success("Message sent successfully! I'll get back to you soon.");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <section className="pt-32 pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-4">
              Get in Touch
            </h1>
            <p className="text-lg text-zinc-400 max-w-xl mx-auto">
              Have a question, project idea, or just want to say hello? 
              I'd love to hear from you!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-white mb-6">Send a Message</h2>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-zinc-300">Your Name</Label>
                      <Input
                        id="name"
                        data-testid="contact-name-input"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        className="bg-zinc-800/50 border-zinc-700 rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-zinc-300">Email Address</Label>
                      <Input
                        id="email"
                        data-testid="contact-email-input"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@example.com"
                        className="bg-zinc-800/50 border-zinc-700 rounded-xl"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="subject" className="text-zinc-300">Subject</Label>
                    <Input
                      id="subject"
                      data-testid="contact-subject-input"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="What's this about?"
                      className="bg-zinc-800/50 border-zinc-700 rounded-xl"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-zinc-300">Message</Label>
                    <Textarea
                      id="message"
                      data-testid="contact-message-input"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Your message..."
                      className="bg-zinc-800/50 border-zinc-700 rounded-xl min-h-[150px]"
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl py-5"
                    data-testid="contact-submit-btn"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    ) : (
                      <Send className="w-5 h-5 mr-2" />
                    )}
                    Send Message
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Info */}
            <div className="space-y-8">
              {/* Info Cards */}
              <div className="space-y-4">
                {contactInfo.map((info, index) => (
                  <Card key={index} className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                        <info.icon className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-zinc-500">{info.label}</p>
                        {info.href ? (
                          <a 
                            href={info.href} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-white hover:text-indigo-400 transition-colors flex items-center gap-1"
                          >
                            {info.value}
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : (
                          <p className="text-white">{info.value}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Social Links */}
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Connect on Social Media</h3>
                  <div className="flex flex-wrap gap-3">
                    {socialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all ${social.color}`}
                      >
                        <social.icon className="w-5 h-5" />
                        {social.label}
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Support Card */}
              <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/30 rounded-2xl">
                <CardContent className="p-6 text-center">
                  <Coffee className="w-10 h-10 text-amber-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-white mb-2">Support My Work</h3>
                  <p className="text-zinc-400 text-sm mb-4">
                    If you like what I do, consider buying me a coffee to help keep the projects going!
                  </p>
                  <a 
                    href="https://buymeacoffee.com/sujansijapati" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <Button className="bg-amber-500 hover:bg-amber-600 text-black rounded-full px-6">
                      <Coffee className="w-4 h-4 mr-2" /> Buy Me a Coffee
                    </Button>
                  </a>
                </CardContent>
              </Card>

              {/* Map */}
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl overflow-hidden">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d77774.87374894788!2d-0.9501!3d52.2405!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x48770d84a7a54041%3A0x17d82ae3ee84e96b!2sNorthampton!5e0!3m2!1sen!2suk!4v1609459200000!5m2!1sen!2suk"
                  width="100%"
                  height="200"
                  style={{ border: 0 }}
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Location Map"
                  className="grayscale hover:grayscale-0 transition-all"
                />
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
