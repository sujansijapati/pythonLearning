import { useState } from "react";
import { useAuth, apiClient } from "@/App";
import { useTheme } from "@/contexts/ThemeContext";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { User, Lock, Bell, Palette, Shield, Loader2, Eye, EyeOff, Check } from "lucide-react";

const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState({});

  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notificationSettings, setNotificationSettings] = useState({
    friendRequests: true,
    messages: true,
    postLikes: true,
    postComments: true,
    mentions: true,
  });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!profileData.name.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.put("/users/profile", profileData);
      updateUser({ ...user, ...res.data });
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      await apiClient.put("/users/password", {
        current_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
      });
      toast.success("Password changed successfully!");
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationSave = async () => {
    setLoading(true);
    try {
      await apiClient.put("/users/notifications", notificationSettings);
      toast.success("Notification preferences saved!");
    } catch (error) {
      toast.error("Failed to save preferences");
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className={`min-h-screen ${theme === "dark" ? "bg-[#09090b]" : "bg-gray-50"}`}>
      <Navigation />

      <div className="pt-20 pb-12 px-4 max-w-4xl mx-auto">
        <h1 className={`text-3xl font-bold mb-8 ${theme === "dark" ? "text-white" : "text-gray-900"}`}>Settings</h1>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className={`grid w-full grid-cols-4 ${theme === "dark" ? "bg-zinc-900/50" : "bg-gray-100"} p-1 rounded-xl`}>
            <TabsTrigger value="profile" className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
              <User className="w-4 h-4 mr-2" /> Profile
            </TabsTrigger>
            <TabsTrigger value="password" className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
              <Lock className="w-4 h-4 mr-2" /> Password
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
              <Bell className="w-4 h-4 mr-2" /> Notifications
            </TabsTrigger>
            <TabsTrigger value="appearance" className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
              <Palette className="w-4 h-4 mr-2" /> Appearance
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile">
            <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`}>
              <CardHeader>
                <CardTitle className={theme === "dark" ? "text-white" : "text-gray-900"}>Profile Information</CardTitle>
                <CardDescription>Update your profile details</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>Name</Label>
                    <Input
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      placeholder="Your name"
                      className={`${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl`}
                      data-testid="settings-name-input"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>Email</Label>
                    <Input
                      value={user?.email || ""}
                      disabled
                      className={`${theme === "dark" ? "bg-zinc-800/50 border-zinc-700" : "bg-gray-100 border-gray-200"} rounded-xl opacity-60`}
                    />
                    <p className="text-xs text-zinc-500">Email cannot be changed</p>
                  </div>

                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>Bio</Label>
                    <Textarea
                      value={profileData.bio}
                      onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                      placeholder="Tell us about yourself..."
                      className={`${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl min-h-[100px]`}
                      data-testid="settings-bio-input"
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="bg-indigo-500 hover:bg-indigo-600 rounded-xl" data-testid="save-profile-btn">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password Settings */}
          <TabsContent value="password">
            <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`}>
              <CardHeader>
                <CardTitle className={theme === "dark" ? "text-white" : "text-gray-900"}>Change Password</CardTitle>
                <CardDescription>Update your password to keep your account secure</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-6">
                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>Current Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword.current ? "text" : "password"}
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        placeholder="Enter current password"
                        className={`${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl pr-10`}
                        data-testid="current-password-input"
                      />
                      <button type="button" onClick={() => togglePasswordVisibility("current")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500">
                        {showPassword.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>New Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword.new ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        placeholder="Enter new password"
                        className={`${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl pr-10`}
                        data-testid="new-password-input"
                      />
                      <button type="button" onClick={() => togglePasswordVisibility("new")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500">
                        {showPassword.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className={theme === "dark" ? "text-zinc-300" : "text-gray-700"}>Confirm New Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword.confirm ? "text" : "password"}
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        placeholder="Confirm new password"
                        className={`${theme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl pr-10`}
                        data-testid="confirm-password-input"
                      />
                      <button type="button" onClick={() => togglePasswordVisibility("confirm")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500">
                        {showPassword.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" disabled={loading} className="bg-indigo-500 hover:bg-indigo-600 rounded-xl" data-testid="change-password-btn">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
                    Change Password
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications">
            <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`}>
              <CardHeader>
                <CardTitle className={theme === "dark" ? "text-white" : "text-gray-900"}>Notification Preferences</CardTitle>
                <CardDescription>Choose what notifications you receive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {[
                  { key: "friendRequests", label: "Friend Requests", desc: "When someone sends you a friend request" },
                  { key: "messages", label: "New Messages", desc: "When you receive a new message" },
                  { key: "postLikes", label: "Post Likes", desc: "When someone likes your post" },
                  { key: "postComments", label: "Post Comments", desc: "When someone comments on your post" },
                  { key: "mentions", label: "Mentions", desc: "When someone mentions you" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between">
                    <div>
                      <p className={`font-medium ${theme === "dark" ? "text-white" : "text-gray-900"}`}>{item.label}</p>
                      <p className={`text-sm ${theme === "dark" ? "text-zinc-400" : "text-gray-500"}`}>{item.desc}</p>
                    </div>
                    <Switch
                      checked={notificationSettings[item.key]}
                      onCheckedChange={(checked) => setNotificationSettings({ ...notificationSettings, [item.key]: checked })}
                    />
                  </div>
                ))}

                <Button onClick={handleNotificationSave} disabled={loading} className="bg-indigo-500 hover:bg-indigo-600 rounded-xl">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                  Save Preferences
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance Settings */}
          <TabsContent value="appearance">
            <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`}>
              <CardHeader>
                <CardTitle className={theme === "dark" ? "text-white" : "text-gray-900"}>Appearance</CardTitle>
                <CardDescription>Customize how Connect looks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${theme === "dark" ? "text-white" : "text-gray-900"}`}>Dark Mode</p>
                    <p className={`text-sm ${theme === "dark" ? "text-zinc-400" : "text-gray-500"}`}>Toggle between light and dark theme</p>
                  </div>
                  <Switch checked={theme === "dark"} onCheckedChange={toggleTheme} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => theme !== "light" && toggleTheme()}
                    className={`p-4 rounded-xl border-2 transition-all ${theme === "light" ? "border-indigo-500" : theme === "dark" ? "border-zinc-700 hover:border-zinc-600" : "border-gray-200"}`}
                  >
                    <div className="w-full h-20 rounded-lg bg-white border border-gray-200 mb-3" />
                    <p className={theme === "dark" ? "text-white" : "text-gray-900"}>Light</p>
                  </button>
                  <button
                    onClick={() => theme !== "dark" && toggleTheme()}
                    className={`p-4 rounded-xl border-2 transition-all ${theme === "dark" ? "border-indigo-500" : "border-gray-200 hover:border-gray-300"}`}
                  >
                    <div className="w-full h-20 rounded-lg bg-zinc-900 border border-zinc-700 mb-3" />
                    <p className={theme === "dark" ? "text-white" : "text-gray-900"}>Dark</p>
                  </button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SettingsPage;
