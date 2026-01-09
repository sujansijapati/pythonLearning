import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { 
  User, 
  Mail,
  ArrowLeft,
  Save,
  Loader2,
  Camera,
  Calendar,
  Zap
} from "lucide-react";
import { toast } from "sonner";

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    avatar: user?.avatar || ""
  });

  const getInitials = (name) => {
    return name?.split(" ").map(n => n[0]).join("").toUpperCase() || "U";
  };

  const calculateProfileCompletion = () => {
    const fields = ["name", "bio", "avatar"];
    const completed = fields.filter(f => formData[f] && formData[f].trim() !== "").length;
    return Math.round(((completed + 1) / 4) * 100); // +1 for email which is always present
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await apiClient.put("/profile", formData);
      updateUser(response.data);
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="lg:col-span-1 bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardContent className="p-6 text-center">
              <div className="relative inline-block mb-4">
                <Avatar className="w-24 h-24 border-4 border-zinc-800">
                  <AvatarImage src={formData.avatar} />
                  <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-2xl">
                    {getInitials(formData.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center border-4 border-zinc-900">
                  <Camera className="w-4 h-4 text-white" />
                </div>
              </div>

              <h2 className="text-xl font-bold text-white mb-1">{user?.name}</h2>
              <p className="text-sm text-zinc-500 mb-4">{user?.email}</p>

              <div className="flex items-center justify-center gap-2 text-xs text-zinc-500 mb-6">
                <Calendar className="w-4 h-4" />
                Joined {formatDate(user?.created_at)}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400">Profile Completion</span>
                  <span className="text-indigo-400 font-medium">{calculateProfileCompletion()}%</span>
                </div>
                <Progress value={calculateProfileCompletion()} className="h-2 bg-zinc-800" />
              </div>
            </CardContent>
          </Card>

          {/* Edit Form */}
          <Card className="lg:col-span-2 bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                  <User className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <CardTitle className="text-white">Edit Profile</CardTitle>
                  <CardDescription className="text-zinc-500">
                    Update your personal information
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-zinc-300">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <Input
                      id="name"
                      data-testid="profile-name-input"
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="bg-zinc-900/50 border-zinc-800 pl-10 focus:border-indigo-500"
                      placeholder="Your full name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-zinc-300">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <Input
                      id="email"
                      data-testid="profile-email-input"
                      type="email"
                      value={user?.email || ""}
                      disabled
                      className="bg-zinc-900/30 border-zinc-800 pl-10 text-zinc-500 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-zinc-600">Email cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="avatar" className="text-zinc-300">Avatar URL</Label>
                  <Input
                    id="avatar"
                    data-testid="profile-avatar-input"
                    type="url"
                    value={formData.avatar}
                    onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                    className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500"
                    placeholder="https://example.com/avatar.jpg"
                  />
                  <p className="text-xs text-zinc-600">Enter a URL for your profile picture</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-zinc-300">Bio</Label>
                  <Textarea
                    id="bio"
                    data-testid="profile-bio-input"
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 min-h-[120px] resize-none"
                    placeholder="Tell us a bit about yourself..."
                  />
                </div>

                <Button
                  data-testid="save-profile-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5 transition-all hover:scale-[1.02] glow-primary-sm"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
