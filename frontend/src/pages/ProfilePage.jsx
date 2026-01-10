import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { UserPlus, UserMinus, MessageCircle, Check, X, Edit2, Loader2, Users, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const ProfilePage = () => {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({ name: "", bio: "" });
  const [saving, setSaving] = useState(false);

  const isOwnProfile = currentUser?.id === userId;

  useEffect(() => {
    if (userId) {
      fetchProfile();
      fetchPosts();
    }
  }, [userId]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/users/${userId}`);
      setProfile(res.data);
      setEditData({ name: res.data.name, bio: res.data.bio || "" });
    } catch (error) {
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async () => {
    try {
      const res = await apiClient.get(`/posts/user/${userId}`);
      setPosts(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const sendFriendRequest = async () => {
    try {
      await apiClient.post(`/friends/request/${userId}`);
      setProfile({ ...profile, friendship_status: "pending_sent" });
      toast.success("Friend request sent!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to send request");
    }
  };

  const acceptFriendRequest = async () => {
    try {
      await apiClient.post(`/friends/accept/${userId}`);
      setProfile({ ...profile, friendship_status: "friends", friend_count: profile.friend_count + 1 });
      toast.success("Friend request accepted!");
    } catch (error) {
      toast.error("Failed to accept request");
    }
  };

  const rejectFriendRequest = async () => {
    try {
      await apiClient.post(`/friends/reject/${userId}`);
      setProfile({ ...profile, friendship_status: "none" });
    } catch (error) {
      toast.error("Failed to reject request");
    }
  };

  const removeFriend = async () => {
    try {
      await apiClient.delete(`/friends/${userId}`);
      setProfile({ ...profile, friendship_status: "none", friend_count: profile.friend_count - 1 });
      toast.success("Friend removed");
    } catch (error) {
      toast.error("Failed to remove friend");
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await apiClient.put("/users/profile", editData);
      setProfile({ ...profile, ...res.data });
      setEditMode(false);
      toast.success("Profile updated!");
    } catch (error) {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = (now - date) / 1000;

    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b]">
        <Navigation />
        <div className="flex justify-center items-center h-[calc(100vh-80px)]">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#09090b]">
        <Navigation />
        <div className="flex flex-col justify-center items-center h-[calc(100vh-80px)]">
          <p className="text-zinc-400 text-lg">User not found</p>
          <Link to="/feed">
            <Button className="mt-4 bg-indigo-500">Go to Feed</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-24 pb-12 px-4 max-w-4xl mx-auto">
        {/* Profile Header */}
        <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl overflow-hidden mb-6" data-testid="profile-card">
          {/* Cover */}
          <div className="h-32 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600" />

          <CardContent className="p-6 -mt-16">
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
              <Avatar className="w-32 h-32 border-4 border-zinc-900 bg-zinc-800">
                <AvatarImage src={profile.avatar} />
                <AvatarFallback className="text-4xl bg-indigo-500/20 text-indigo-400">
                  {profile.name?.[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1">
                <h1 className="text-2xl font-bold text-white" data-testid="profile-name">{profile.name}</h1>
                {profile.bio && <p className="text-zinc-400 mt-1">{profile.bio}</p>}
                <div className="flex items-center gap-4 mt-2 text-sm text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" /> {profile.friend_count} friends
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="w-4 h-4" /> {profile.post_count} posts
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 mt-4 sm:mt-0">
                {isOwnProfile ? (
                  <Dialog open={editMode} onOpenChange={setEditMode}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="border-zinc-700 text-zinc-300" data-testid="edit-profile-btn">
                        <Edit2 className="w-4 h-4 mr-2" /> Edit Profile
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-900 border-zinc-800">
                      <DialogHeader>
                        <DialogTitle className="text-white">Edit Profile</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <div>
                          <label className="text-sm text-zinc-400">Name</label>
                          <Input
                            value={editData.name}
                            onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                            className="bg-zinc-800 border-zinc-700 mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm text-zinc-400">Bio</label>
                          <Textarea
                            value={editData.bio}
                            onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                            className="bg-zinc-800 border-zinc-700 mt-1"
                            placeholder="Tell us about yourself..."
                          />
                        </div>
                        <Button onClick={saveProfile} disabled={saving} className="w-full bg-indigo-500 hover:bg-indigo-600">
                          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                          Save Changes
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                ) : currentUser && (
                  <>
                    {profile.friendship_status === "none" && (
                      <Button onClick={sendFriendRequest} className="bg-indigo-500 hover:bg-indigo-600" data-testid="add-friend-btn">
                        <UserPlus className="w-4 h-4 mr-2" /> Add Friend
                      </Button>
                    )}
                    {profile.friendship_status === "pending_sent" && (
                      <Button disabled className="bg-zinc-700">
                        Request Sent
                      </Button>
                    )}
                    {profile.friendship_status === "pending_received" && (
                      <div className="flex gap-2">
                        <Button onClick={acceptFriendRequest} className="bg-emerald-500 hover:bg-emerald-600">
                          <Check className="w-4 h-4 mr-2" /> Accept
                        </Button>
                        <Button onClick={rejectFriendRequest} variant="outline" className="border-zinc-700">
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                    {profile.friendship_status === "friends" && (
                      <div className="flex gap-2">
                        <Link to={`/messages/${userId}`}>
                          <Button variant="outline" className="border-zinc-700 text-zinc-300">
                            <MessageCircle className="w-4 h-4 mr-2" /> Message
                          </Button>
                        </Link>
                        <Button onClick={removeFriend} variant="outline" className="border-red-500/50 text-red-400 hover:bg-red-500/10">
                          <UserMinus className="w-4 h-4 mr-2" /> Unfriend
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Posts */}
        <h2 className="text-lg font-semibold text-white mb-4">Posts</h2>
        {posts.length === 0 ? (
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardContent className="p-8 text-center">
              <p className="text-zinc-500">No posts yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Card key={post.id} className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={post.user_avatar} />
                      <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                        {post.user_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-white font-medium">{post.user_name}</p>
                      <p className="text-xs text-zinc-500">{formatTime(post.created_at)}</p>
                    </div>
                  </div>
                  <p className="text-zinc-200 whitespace-pre-wrap">{post.content}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
