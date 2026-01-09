import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Settings, 
  ArrowLeft,
  Bell,
  Mail,
  Moon,
  Save,
  Loader2,
  Shield,
  Zap
} from "lucide-react";
import { toast } from "sonner";

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    theme: user?.settings?.theme || "dark",
    notifications_enabled: user?.settings?.notifications_enabled ?? true,
    email_notifications: user?.settings?.email_notifications ?? true
  });

  const handleSave = async () => {
    setLoading(true);

    try {
      const response = await apiClient.put("/settings", settings);
      updateUser(response.data);
      toast.success("Settings saved successfully!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  const settingsSections = [
    {
      title: "Notifications",
      description: "Configure how you receive notifications",
      icon: Bell,
      iconBg: "bg-purple-500/10",
      iconColor: "text-purple-400",
      items: [
        {
          id: "notifications_enabled",
          label: "Push Notifications",
          description: "Receive push notifications for important updates",
          icon: Bell,
          value: settings.notifications_enabled,
          onChange: (checked) => setSettings({ ...settings, notifications_enabled: checked })
        },
        {
          id: "email_notifications",
          label: "Email Notifications",
          description: "Receive email notifications for activity updates",
          icon: Mail,
          value: settings.email_notifications,
          onChange: (checked) => setSettings({ ...settings, email_notifications: checked })
        }
      ]
    },
    {
      title: "Appearance",
      description: "Customize how the app looks",
      icon: Moon,
      iconBg: "bg-cyan-500/10",
      iconColor: "text-cyan-400",
      items: [
        {
          id: "theme",
          label: "Dark Mode",
          description: "Use dark theme for better visibility at night",
          icon: Moon,
          value: settings.theme === "dark",
          onChange: (checked) => setSettings({ ...settings, theme: checked ? "dark" : "light" })
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      <div className="max-w-3xl mx-auto">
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
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Settings</h1>
            <p className="text-zinc-500">Manage your preferences</p>
          </div>
        </div>

        <div className="space-y-6">
          {settingsSections.map((section) => (
            <Card key={section.title} className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl ${section.iconBg} flex items-center justify-center`}>
                    <section.icon className={`w-5 h-5 ${section.iconColor}`} />
                  </div>
                  <div>
                    <CardTitle className="text-white">{section.title}</CardTitle>
                    <CardDescription className="text-zinc-500">
                      {section.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {section.items.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`setting-${item.id}`}
                    className="flex items-center justify-between p-4 rounded-xl bg-zinc-800/30 hover:bg-zinc-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
                        <item.icon className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div>
                        <Label htmlFor={item.id} className="text-white font-medium cursor-pointer">
                          {item.label}
                        </Label>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.description}</p>
                      </div>
                    </div>
                    <Switch
                      id={item.id}
                      data-testid={`switch-${item.id}`}
                      checked={item.value}
                      onCheckedChange={item.onChange}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}

          {/* Security Section */}
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <CardTitle className="text-white">Security</CardTitle>
                  <CardDescription className="text-zinc-500">
                    Your account security status
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Account Secured</p>
                    <p className="text-xs text-zinc-400">Your account is protected with JWT authentication</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button
            data-testid="save-settings-btn"
            onClick={handleSave}
            disabled={loading}
            className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5 transition-all hover:scale-[1.02] glow-primary-sm"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
