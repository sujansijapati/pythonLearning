import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Activity, 
  Bell,
  ArrowLeft,
  Clock,
  User,
  Settings,
  CheckCircle,
  Check,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

const ActivitiesPage = () => {
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [activitiesRes, notificationsRes] = await Promise.all([
        apiClient.get("/activities"),
        apiClient.get("/notifications")
      ]);
      setActivities(activitiesRes.data);
      setNotifications(notificationsRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await apiClient.put(`/notifications/${notificationId}/read`);
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      toast.error("Failed to mark as read");
    }
  };

  const markAllAsRead = async () => {
    setMarkingAll(true);
    try {
      await apiClient.put("/notifications/read-all");
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Failed to mark all as read");
    } finally {
      setMarkingAll(false);
    }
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

  const getActivityColor = (type) => {
    switch (type) {
      case "login": return "bg-cyan-500/10 border-cyan-500/20";
      case "profile": return "bg-purple-500/10 border-purple-500/20";
      case "settings": return "bg-amber-500/10 border-amber-500/20";
      case "account": return "bg-emerald-500/10 border-emerald-500/20";
      default: return "bg-indigo-500/10 border-indigo-500/20";
    }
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

  const formatFullDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            data-testid="back-to-dashboard-btn"
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Activity Center</h1>
            <p className="text-zinc-500">Track your activities and notifications</p>
          </div>
        </div>

        <Tabs defaultValue="activities" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-zinc-900/50 p-1 rounded-xl mb-6">
            <TabsTrigger 
              data-testid="activities-tab"
              value="activities" 
              className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
            >
              <Activity className="w-4 h-4 mr-2" />
              Activities
            </TabsTrigger>
            <TabsTrigger 
              data-testid="notifications-tab"
              value="notifications" 
              className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white relative"
            >
              <Bell className="w-4 h-4 mr-2" />
              Notifications
              {unreadCount > 0 && (
                <Badge className="ml-2 bg-red-500 text-white text-xs px-1.5 py-0.5">
                  {unreadCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <TabsContent value="activities">
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <Activity className="w-5 h-5 text-indigo-400" />
                      Your Activities
                    </CardTitle>
                    <CardDescription className="text-zinc-500">
                      A complete history of your account activities
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {activities.length === 0 ? (
                      <div className="text-center py-12 text-zinc-500">
                        <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No activities yet</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {activities.map((activity, index) => (
                          <div
                            key={activity.id}
                            data-testid={`activity-${index}`}
                            className={`flex items-start gap-4 p-4 rounded-xl border ${getActivityColor(activity.type)} transition-all hover:scale-[1.01]`}
                          >
                            <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center flex-shrink-0">
                              {getActivityIcon(activity.type)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <p className="text-sm font-medium text-white">{activity.title}</p>
                                <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
                                  {activity.type}
                                </Badge>
                              </div>
                              {activity.description && (
                                <p className="text-sm text-zinc-400 mb-2">{activity.description}</p>
                              )}
                              <div className="flex items-center gap-2 text-xs text-zinc-600">
                                <Clock className="w-3 h-3" />
                                <span title={formatFullDate(activity.created_at)}>
                                  {formatDate(activity.created_at)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="notifications">
                <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-white flex items-center gap-2">
                          <Bell className="w-5 h-5 text-purple-400" />
                          Notifications
                        </CardTitle>
                        <CardDescription className="text-zinc-500">
                          Stay updated with important alerts
                        </CardDescription>
                      </div>
                      {unreadCount > 0 && (
                        <Button
                          data-testid="mark-all-read-btn"
                          variant="outline"
                          size="sm"
                          onClick={markAllAsRead}
                          disabled={markingAll}
                          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                        >
                          {markingAll ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          ) : (
                            <Check className="w-4 h-4 mr-2" />
                          )}
                          Mark all as read
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {notifications.length === 0 ? (
                      <div className="text-center py-12 text-zinc-500">
                        <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>No notifications yet</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {notifications.map((notification, index) => (
                          <div
                            key={notification.id}
                            data-testid={`notification-${index}`}
                            className={`flex items-start gap-4 p-4 rounded-xl border transition-all hover:scale-[1.01] cursor-pointer ${
                              notification.read 
                                ? "bg-zinc-800/20 border-zinc-800" 
                                : "bg-indigo-500/10 border-indigo-500/20"
                            }`}
                            onClick={() => !notification.read && markAsRead(notification.id)}
                          >
                            <div className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 ${
                              notification.read ? "bg-zinc-600" : "bg-indigo-500"
                            }`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <p className="text-sm font-medium text-white">{notification.title}</p>
                                <Badge variant="outline" className={`text-xs ${
                                  notification.read 
                                    ? "border-zinc-700 text-zinc-500" 
                                    : "border-indigo-500/50 text-indigo-400"
                                }`}>
                                  {notification.read ? "Read" : "New"}
                                </Badge>
                              </div>
                              <p className="text-sm text-zinc-400 mb-2">{notification.message}</p>
                              <div className="flex items-center gap-2 text-xs text-zinc-600">
                                <Clock className="w-3 h-3" />
                                <span title={formatFullDate(notification.created_at)}>
                                  {formatDate(notification.created_at)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
};

export default ActivitiesPage;
