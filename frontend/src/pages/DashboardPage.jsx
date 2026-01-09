import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  LayoutDashboard, 
  User, 
  Settings, 
  Bell, 
  Activity,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Calendar,
  CheckCircle,
  Clock,
  Zap,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, activitiesRes, notificationsRes] = await Promise.all([
        apiClient.get("/stats"),
        apiClient.get("/activities"),
        apiClient.get("/notifications")
      ]);
      setStats(statsRes.data);
      setActivities(activitiesRes.data.slice(0, 5));
      setNotifications(notificationsRes.data.slice(0, 5));
    } catch (error) {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case "login": return <Clock className="w-4 h-4 text-cyan-400" />;
      case "profile": return <User className="w-4 h-4 text-purple-400" />;
      case "settings": return <Settings className="w-4 h-4 text-amber-400" />;
      case "account": return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      default: return <Activity className="w-4 h-4 text-indigo-400" />;
    }
  };

  const getInitials = (name) => {
    return name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard", active: true },
    { icon: Sparkles, label: "AI Assistant", path: "/ai" },
    { icon: User, label: "Profile", path: "/profile" },
    { icon: Activity, label: "Activities", path: "/activities" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-zinc-900/50 border-r border-zinc-800 z-50 transform transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex flex-col h-full p-6">
          {/* Logo */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">Nexus</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-zinc-400"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2">
            {navItems.map((item) => (
              <Button
                key={item.path}
                data-testid={`nav-${item.label.toLowerCase()}`}
                variant="ghost"
                onClick={() => navigate(item.path)}
                className={`w-full justify-start gap-3 ${
                  item.active 
                    ? "bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20" 
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </Button>
            ))}
          </nav>

          {/* User Section */}
          <div className="pt-6 border-t border-zinc-800">
            <div className="flex items-center gap-3 mb-4">
              <Avatar className="w-10 h-10 border border-zinc-700">
                <AvatarImage src={user?.avatar} />
                <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                  {getInitials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
              </div>
            </div>
            <Button
              data-testid="logout-btn"
              variant="ghost"
              onClick={handleLogout}
              className="w-full justify-start gap-3 text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="w-5 h-5" />
              Log Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 glass-heavy px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden text-zinc-400"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-white">Dashboard</h1>
                <p className="text-sm text-zinc-500">Welcome back, {user?.name?.split(" ")[0]}!</p>
              </div>
            </div>
            <Button
              data-testid="notifications-btn"
              variant="ghost"
              size="icon"
              onClick={() => navigate("/activities")}
              className="relative text-zinc-400 hover:text-white"
            >
              <Bell className="w-5 h-5" />
              {stats?.unread_notifications > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </Button>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6 space-y-6" data-testid="dashboard-content">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="stats-grid">
                <Card data-testid="stat-card-activities" className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                        <Activity className="w-6 h-6 text-indigo-400" />
                      </div>
                      <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats?.total_activities || 0}</p>
                    <p className="text-sm text-zinc-500">Total Activities</p>
                  </CardContent>
                </Card>

                <Card data-testid="stat-card-notifications" className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                        <Bell className="w-6 h-6 text-purple-400" />
                      </div>
                      {stats?.unread_notifications > 0 && (
                        <Badge className="bg-red-500/20 text-red-400 border-red-500/50">
                          {stats.unread_notifications} new
                        </Badge>
                      )}
                    </div>
                    <p className="text-3xl font-bold text-white">{stats?.unread_notifications || 0}</p>
                    <p className="text-sm text-zinc-500">Unread Notifications</p>
                  </CardContent>
                </Card>

                <Card data-testid="stat-card-days" className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-cyan-400" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats?.days_active || 1}</p>
                    <p className="text-sm text-zinc-500">Days Active</p>
                  </CardContent>
                </Card>

                <Card data-testid="stat-card-profile" className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-pink-400" />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats?.profile_completion || 0}%</p>
                    <p className="text-sm text-zinc-500">Profile Complete</p>
                    <Progress 
                      value={stats?.profile_completion || 0} 
                      className="mt-3 h-1.5 bg-zinc-800" 
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Activity & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Activity */}
                <Card className="lg:col-span-2 bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Activity className="w-5 h-5 text-indigo-400" />
                      Recent Activity
                    </CardTitle>
                    <CardDescription className="text-zinc-500">
                      Your latest actions and events
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {activities.length === 0 ? (
                      <div className="text-center py-8 text-zinc-500">
                        No recent activity
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {activities.map((activity, index) => (
                          <div
                            key={activity.id}
                            data-testid={`activity-item-${index}`}
                            className="flex items-center gap-4 p-3 rounded-xl bg-zinc-800/30 hover:bg-zinc-800/50 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
                              {getActivityIcon(activity.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white">{activity.title}</p>
                              <p className="text-xs text-zinc-500">{activity.description}</p>
                            </div>
                            <span className="text-xs text-zinc-600">{formatDate(activity.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <Button
                      data-testid="view-all-activities-btn"
                      variant="ghost"
                      className="w-full mt-4 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10"
                      onClick={() => navigate("/activities")}
                    >
                      View All Activities
                    </Button>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Zap className="w-5 h-5 text-amber-400" />
                      Quick Actions
                    </CardTitle>
                    <CardDescription className="text-zinc-500">
                      Common tasks
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      data-testid="quick-ai-assistant-btn"
                      variant="outline"
                      onClick={() => navigate("/ai")}
                      className="w-full justify-start gap-3 border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 hover:text-white"
                    >
                      <Sparkles className="w-4 h-4" />
                      AI Assistant
                    </Button>
                    <Button
                      data-testid="quick-edit-profile-btn"
                      variant="outline"
                      onClick={() => navigate("/profile")}
                      className="w-full justify-start gap-3 border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      <User className="w-4 h-4" />
                      Edit Profile
                    </Button>
                    <Button
                      data-testid="quick-settings-btn"
                      variant="outline"
                      onClick={() => navigate("/settings")}
                      className="w-full justify-start gap-3 border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      <Settings className="w-4 h-4" />
                      Update Settings
                    </Button>
                    <Button
                      data-testid="quick-notifications-btn"
                      variant="outline"
                      onClick={() => navigate("/activities")}
                      className="w-full justify-start gap-3 border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    >
                      <Bell className="w-4 h-4" />
                      View Notifications
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Notifications Preview */}
              {notifications.length > 0 && (
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Bell className="w-5 h-5 text-purple-400" />
                      Recent Notifications
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {notifications.slice(0, 3).map((notification, index) => (
                        <div
                          key={notification.id}
                          data-testid={`notification-item-${index}`}
                          className={`flex items-start gap-4 p-4 rounded-xl ${
                            notification.read ? "bg-zinc-800/20" : "bg-indigo-500/10 border border-indigo-500/20"
                          }`}
                        >
                          <div className={`w-2 h-2 rounded-full mt-2 ${notification.read ? "bg-zinc-600" : "bg-indigo-500"}`} />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-white">{notification.title}</p>
                            <p className="text-xs text-zinc-400 mt-1">{notification.message}</p>
                            <span className="text-xs text-zinc-600 mt-2 inline-block">
                              {formatDate(notification.created_at)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
