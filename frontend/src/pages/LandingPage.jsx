import { useNavigate } from "react-router-dom";
import { useAuth } from "@/App";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  LayoutDashboard, 
  User, 
  Settings, 
  Bell, 
  Activity,
  Shield,
  Zap,
  ArrowRight,
  Sparkles
} from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const features = [
    {
      icon: LayoutDashboard,
      title: "Personal Dashboard",
      description: "Get a bird's eye view of your activities, stats, and notifications in one place.",
      color: "text-indigo-400",
      bgColor: "bg-indigo-500/10"
    },
    {
      icon: User,
      title: "Profile Management",
      description: "Customize your profile with avatar, bio, and personal information.",
      color: "text-purple-400",
      bgColor: "bg-purple-500/10"
    },
    {
      icon: Bell,
      title: "Smart Notifications",
      description: "Stay updated with real-time notifications about your account activity.",
      color: "text-cyan-400",
      bgColor: "bg-cyan-500/10"
    },
    {
      icon: Activity,
      title: "Activity Tracking",
      description: "Track all your activities and actions with detailed history.",
      color: "text-pink-400",
      bgColor: "bg-pink-500/10"
    },
    {
      icon: Settings,
      title: "Customizable Settings",
      description: "Personalize your experience with theme and notification preferences.",
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10"
    },
    {
      icon: Shield,
      title: "Secure Authentication",
      description: "Your data is protected with industry-standard security measures.",
      color: "text-amber-400",
      bgColor: "bg-amber-500/10"
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090b] overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-heavy">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Nexus</span>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <Button
                data-testid="go-to-dashboard-btn"
                onClick={() => navigate("/dashboard")}
                className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-6 transition-all hover:scale-105 glow-primary-sm"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <>
                <Button
                  data-testid="login-nav-btn"
                  variant="ghost"
                  onClick={() => navigate("/auth")}
                  className="text-zinc-400 hover:text-white"
                >
                  Sign In
                </Button>
                <Button
                  data-testid="get-started-btn"
                  onClick={() => navigate("/auth")}
                  className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-6 transition-all hover:scale-105 glow-primary-sm"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[150px]" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8 animate-fade-in-up">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span className="text-sm text-zinc-400">Your Personal Command Center</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white mb-6 animate-fade-in-up stagger-1">
            Take Control of Your
            <span className="block gradient-text mt-2">Digital Life</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-12 animate-fade-in-up stagger-2">
            A beautiful, modern dashboard to manage your profile, track activities, 
            and stay on top of everything that matters to you.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up stagger-3">
            <Button
              data-testid="hero-get-started-btn"
              onClick={() => navigate(user ? "/dashboard" : "/auth")}
              size="lg"
              className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg transition-all hover:scale-105 glow-primary animate-pulse-glow"
            >
              {user ? "Open Dashboard" : "Start for Free"}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              data-testid="hero-learn-more-btn"
              variant="outline"
              size="lg"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              className="rounded-full border-zinc-700 text-zinc-300 hover:bg-white/5 px-8 py-6 text-lg"
            >
              Learn More
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 mt-20 animate-fade-in-up stagger-4">
            {[
              { value: "100%", label: "Free to Use" },
              { value: "Secure", label: "Authentication" },
              { value: "Real-time", label: "Updates" }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold gradient-text">{stat.value}</div>
                <div className="text-sm text-zinc-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Everything You Need
            </h2>
            <p className="text-zinc-400 max-w-xl mx-auto">
              Powerful features designed to help you manage your digital presence efficiently.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card
                key={index}
                data-testid={`feature-card-${index}`}
                className="bg-zinc-900/50 border-zinc-800 p-6 rounded-2xl card-hover"
              >
                <div className={`w-12 h-12 rounded-xl ${feature.bgColor} flex items-center justify-center mb-4`}>
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-cyan-500/10 border-white/10 p-12 rounded-3xl text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-transparent to-purple-500/5" />
            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Ready to Get Started?
              </h2>
              <p className="text-zinc-400 mb-8 max-w-lg mx-auto">
                Create your free account today and start managing your digital life with style.
              </p>
              <Button
                data-testid="cta-signup-btn"
                onClick={() => navigate("/auth")}
                size="lg"
                className="rounded-full bg-white text-zinc-900 hover:bg-zinc-100 px-8 py-6 text-lg font-semibold transition-all hover:scale-105"
              >
                Create Free Account
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-semibold text-white">Nexus</span>
          </div>
          <p className="text-sm text-zinc-500">
            © 2025 Nexus Dashboard. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
