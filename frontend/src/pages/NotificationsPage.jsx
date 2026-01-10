import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { useTheme } from "@/contexts/ThemeContext";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Bell, UserPlus, Heart, MessageCircle, AtSign, Check, X, Loader2, Trash2 } from "lucide-react";

const NotificationsPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await apiClient.get("/notifications");
      setNotifications(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      console.error(error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiClient.put("/notifications/read-all");
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Failed to mark all as read");
    }
  };

  const deleteNotification = async (id) => {
    try {
      await apiClient.delete(`/notifications/${id}`);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (error) {
      toast.error("Failed to delete notification");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "friend_request": return <UserPlus className="w-5 h-5 text-indigo-400" />;
      case "friend_accepted": return <Check className="w-5 h-5 text-emerald-400" />;
      case "like": return <Heart className="w-5 h-5 text-pink-400" />;
      case "comment": return <MessageCircle className="w-5 h-5 text-blue-400" />;
      case "mention": return <AtSign className="w-5 h-5 text-amber-400" />;
      case "message": return <MessageCircle className="w-5 h-5 text-emerald-400" />;
      default: return <Bell className="w-5 h-5 text-zinc-400" />;
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = (now - date) / 1000;

    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className={`min-h-screen ${theme === "dark" ? "bg-[#09090b]" : "bg-gray-50"}`}>
      <Navigation />

      <div className="pt-20 pb-12 px-4 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className={`text-2xl font-bold ${theme === "dark" ? "text-white" : "text-gray-900"}`}>Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-zinc-500">{unreadCount} unread</p>
            )}
          </div>
          {notifications.length > 0 && (
            <Button variant="outline" size="sm" onClick={markAllAsRead} className={`${theme === "dark" ? "border-zinc-700" : "border-gray-200"}`}>
              <Check className="w-4 h-4 mr-2" /> Mark all read
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          </div>
        ) : notifications.length === 0 ? (
          <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`}>
            <CardContent className="p-12 text-center">
              <Bell className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
              <p className={theme === "dark" ? "text-zinc-400" : "text-gray-500"}>No notifications yet</p>
              <p className="text-sm text-zinc-500 mt-1">When you get notifications, they'll show up here</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-xl transition-all ${!notification.read ? (theme === "dark" ? "bg-indigo-500/5 border-indigo-500/20" : "bg-indigo-50 border-indigo-100") : ""}`}
                onClick={() => !notification.read && markAsRead(notification.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${theme === "dark" ? "bg-zinc-800" : "bg-gray-100"}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={`${theme === "dark" ? "text-white" : "text-gray-900"} ${!notification.read ? "font-medium" : ""}`}>
                            {notification.message}
                          </p>
                          <p className="text-sm text-zinc-500 mt-1">{formatTime(notification.created_at)}</p>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          {!notification.read && (
                            <div className="w-2 h-2 rounded-full bg-indigo-500" />
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-zinc-500 hover:text-red-400"
                            onClick={(e) => { e.stopPropagation(); deleteNotification(notification.id); }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      
                      {notification.action_url && (
                        <Link to={notification.action_url}>
                          <Button size="sm" variant="outline" className="mt-2 rounded-lg">
                            View
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
