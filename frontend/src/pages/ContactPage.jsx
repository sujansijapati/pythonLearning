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
import { 
  Mail, 
  MessageCircle, 
  MapPin, 
  Send,
  Loader2,
  Github,
  Instagram,
  Facebook,
  Phone,
  Clock,
  CheckCircle
} from "lucide-react";

const ContactPage = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const contactInfo = [
    {
      icon: Mail,
      label: "Email",
      value: "info.sujansijapati@gmail.com",
      href: "mailto:info.sujansijapati@gmail.com",
      color: "text-indigo-400",
      bgColor: "bg-indigo-500/10"
    },
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: "+44 7570 503962",
      href: "https://wa.me/447570503962",
      color: "text-green-400",
      bgColor: "bg-green-500/10"
    },
    {
      icon: MapPin,
      label: "Location",
      value: "Northampton, NN1 4DX, UK",
      href: null,
      color: "text-pink-400",
      bgColor: "bg-pink-500/10"
    }
  ];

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
      toast.success("Message sent successfully!");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-32 pb-12 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <Badge className="mb-4 bg-indigo-500/10 text-indigo-400 border-indigo-500/30">
            Get In Touch
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            Let's Work
            <span className="block gradient-text">Together</span>
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Have a question or want to collaborate? Feel free to reach out through any of the channels below.
          </p>
        </div>
      </section>

      {/* Contact Content */}
      <section className="py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Contact Form */}
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-3xl">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <Send className="w-6 h-6 text-indigo-400" />
                  Send a Message
                </h2>

                {sent ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">Message Sent!</h3>
                    <p className="text-zinc-400 mb-6">Thank you for reaching out. I'll get back to you soon.</p>
                    <Button
                      onClick={() => setSent(false)}
                      variant="outline"
                      className="border-zinc-700 text-zinc-300"
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-zinc-300">Your Name</Label>
                        <Input
                          id="name"
                          data-testid="contact-name-input"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="John Doe"
                          className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-zinc-300">Your Email</Label>
                        <Input
                          id="email"
                          data-testid="contact-email-input"
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="john@example.com"
                          className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500"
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
                        placeholder="How can I help you?"
                        className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message" className="text-zinc-300">Message</Label>
                      <Textarea
                        id="message"
                        data-testid="contact-message-input"
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Write your message here..."
                        className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 min-h-[150px] resize-none"
                      />
                    </div>
                    <Button
                      type="submit"
                      data-testid="contact-submit-btn"
                      disabled={loading}
                      className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5 transition-all hover:scale-[1.02] glow-primary-sm"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      ) : (
                        <Send className="w-5 h-5 mr-2" />
                      )}
                      Send Message
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            {/* Contact Info & Map */}
            <div className="space-y-6">
              {/* Contact Cards */}
              <div className="grid grid-cols-1 gap-4">
                {contactInfo.map((info, index) => (
                  <Card
                    key={index}
                    data-testid={`contact-info-${info.label.toLowerCase()}`}
                    className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover"
                  >
                    <CardContent className="p-5">
                      {info.href ? (
                        <a
                          href={info.href}
                          target={info.href.startsWith("http") ? "_blank" : undefined}
                          rel={info.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="flex items-center gap-4 group"
                        >
                          <div className={`w-12 h-12 rounded-xl ${info.bgColor} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                            <info.icon className={`w-6 h-6 ${info.color}`} />
                          </div>
                          <div>
                            <p className="text-sm text-zinc-500">{info.label}</p>
                            <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                              {info.value}
                            </p>
                          </div>
                        </a>
                      ) : (
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl ${info.bgColor} flex items-center justify-center`}>
                            <info.icon className={`w-6 h-6 ${info.color}`} />
                          </div>
                          <div>
                            <p className="text-sm text-zinc-500">{info.label}</p>
                            <p className="text-white font-medium">{info.value}</p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Social Links */}
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-5">
                  <h3 className="text-white font-semibold mb-4">Connect on Social Media</h3>
                  <div className="flex items-center gap-3">
                    {socialLinks.map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`contact-social-${social.label.toLowerCase()}`}
                        className={`w-12 h-12 rounded-xl bg-zinc-800/50 flex items-center justify-center text-zinc-400 transition-all ${social.color}`}
                        title={social.label}
                      >
                        <social.icon className="w-5 h-5" />
                      </a>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Map */}
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-4 border-b border-zinc-800">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-pink-400" />
                      My Location
                    </h3>
                  </div>
                  <div className="aspect-video">
                    <iframe
                      data-testid="location-map"
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2442.5397671071087!2d-0.9012!3d52.2405!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x48770e9c3e5a4c3f%3A0x1!2sNorthampton%20NN1%204DX%2C%20UK!5e0!3m2!1sen!2suk!4v1234567890"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen=""
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Location Map"
                      className="grayscale contrast-125 opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-500"
                    />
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
