import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Settings, Users, Star, FolderOpen, Mail, Trash2, Check, Loader2 } from "lucide-react";

const AdminPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes, messagesRes] = await Promise.all([
        apiClient.get("/admin/stats"),
        apiClient.get("/admin/users"),
        apiClient.get("/admin/messages")
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setMessages(messagesRes.data);
    } catch (error) {
      toast.error("Failed to load admin data");
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm("Delete this user and all their data?")) return;
    try {
      await apiClient.delete(`/admin/users/${userId}`);
      toast.success("User deleted");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to delete user");
    }
  };

  const markRead = async (messageId) => {
    try {
      await apiClient.put(`/admin/messages/${messageId}/read`);
      setMessages(messages.map(m => m.id === messageId ? { ...m, read: true } : m));
    } catch (error) {
      toast.error("Failed to mark as read");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <section className="pt-32 pb-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <Settings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
              <p className="text-zinc-500">Welcome back, {user?.name}</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Users", value: stats?.users, icon: Users, color: "text-indigo-400", bg: "bg-indigo-500/10" },
              { label: "Reviews", value: stats?.reviews, icon: Star, color: "text-amber-400", bg: "bg-amber-500/10" },
              { label: "Projects", value: stats?.projects, icon: FolderOpen, color: "text-emerald-400", bg: "bg-emerald-500/10" },
              { label: "Messages", value: stats?.messages, icon: Mail, color: "text-pink-400", bg: "bg-pink-500/10", badge: stats?.unread_messages }
            ].map((stat, i) => (
              <Card key={i} className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                      <stat.icon className={`w-5 h-5 ${stat.color}`} />
                    </div>
                    {stat.badge > 0 && <Badge className="bg-red-500 text-white">{stat.badge} new</Badge>}
                  </div>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-sm text-zinc-500">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {["overview", "users", "messages"].map((tab) => (
              <Button key={tab} variant={activeTab === tab ? "default" : "outline"} onClick={() => setActiveTab(tab)}
                className={activeTab === tab ? "bg-indigo-500" : "border-zinc-700 text-zinc-400"}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Button>
            ))}
          </div>

          {activeTab === "users" && (
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardHeader><CardTitle className="text-white">All Users</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-4 bg-zinc-800/30 rounded-xl">
                      <div>
                        <p className="text-white font-medium">{u.name}</p>
                        <p className="text-sm text-zinc-500">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={u.role === "admin" ? "border-amber-500 text-amber-400" : "border-zinc-600 text-zinc-400"}>
                          {u.role}
                        </Badge>
                        {u.role !== "admin" && (
                          <Button variant="ghost" size="icon" onClick={() => deleteUser(u.id)} className="text-zinc-500 hover:text-red-400">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "messages" && (
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardHeader><CardTitle className="text-white">Contact Messages</CardTitle></CardHeader>
              <CardContent>
                {messages.length === 0 ? (
                  <p className="text-zinc-500 text-center py-8">No messages yet</p>
                ) : (
                  <div className="space-y-3">
                    {messages.map((m) => (
                      <div key={m.id} className={`p-4 rounded-xl ${m.read ? "bg-zinc-800/20" : "bg-indigo-500/10 border border-indigo-500/30"}`}>
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="text-white font-medium">{m.name}</p>
                            <p className="text-sm text-indigo-400">{m.email}</p>
                          </div>
                          {!m.read && (
                            <Button variant="ghost" size="sm" onClick={() => markRead(m.id)} className="text-zinc-400">
                              <Check className="w-4 h-4 mr-1" /> Mark Read
                            </Button>
                          )}
                        </div>
                        <p className="text-sm text-zinc-300 font-medium mb-1">{m.subject}</p>
                        <p className="text-sm text-zinc-400">{m.message}</p>
                        <p className="text-xs text-zinc-600 mt-2">{new Date(m.created_at).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {activeTab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardHeader><CardTitle className="text-white">Recent Users</CardTitle></CardHeader>
                <CardContent>
                  {users.slice(0, 5).map((u) => (
                    <div key={u.id} className="flex items-center justify-between py-2">
                      <span className="text-zinc-300">{u.name}</span>
                      <span className="text-xs text-zinc-500">{new Date(u.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardHeader><CardTitle className="text-white">Unread Messages</CardTitle></CardHeader>
                <CardContent>
                  {messages.filter(m => !m.read).slice(0, 5).map((m) => (
                    <div key={m.id} className="py-2">
                      <p className="text-zinc-300">{m.subject}</p>
                      <p className="text-xs text-zinc-500">from {m.name}</p>
                    </div>
                  ))}
                  {messages.filter(m => !m.read).length === 0 && (
                    <p className="text-zinc-500">All caught up!</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminPage;
