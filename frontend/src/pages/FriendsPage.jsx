import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, UserPlus, Check, X, MessageCircle, Loader2, Users, UserCheck } from "lucide-react";

const FriendsPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("friends");
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchFriends();
    fetchRequests();
  }, []);

  const fetchFriends = async () => {
    try {
      const res = await apiClient.get("/friends");
      setFriends(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRequests = async () => {
    try {
      const res = await apiClient.get("/friends/requests");
      setRequests(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const searchUsers = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const res = await apiClient.get(`/users/search?q=${encodeURIComponent(query)}`);
      setSearchResults(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setSearching(false);
    }
  };

  const sendFriendRequest = async (userId) => {
    try {
      await apiClient.post(`/friends/request/${userId}`);
      setSearchResults(searchResults.map(u => 
        u.id === userId ? { ...u, friendRequestSent: true } : u
      ));
      toast.success("Friend request sent!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to send request");
    }
  };

  const acceptRequest = async (userId) => {
    try {
      await apiClient.post(`/friends/accept/${userId}`);
      const acceptedUser = requests.find(r => r.id === userId);
      setRequests(requests.filter(r => r.id !== userId));
      if (acceptedUser) {
        setFriends([...friends, acceptedUser]);
      }
      toast.success("Friend request accepted!");
    } catch (error) {
      toast.error("Failed to accept request");
    }
  };

  const rejectRequest = async (userId) => {
    try {
      await apiClient.post(`/friends/reject/${userId}`);
      setRequests(requests.filter(r => r.id !== userId));
    } catch (error) {
      toast.error("Failed to reject request");
    }
  };

  const removeFriend = async (userId) => {
    try {
      await apiClient.delete(`/friends/${userId}`);
      setFriends(friends.filter(f => f.id !== userId));
      toast.success("Friend removed");
    } catch (error) {
      toast.error("Failed to remove friend");
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-24 pb-12 px-4 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-400" /> Friends
          </h1>
          {requests.length > 0 && (
            <Badge className="bg-indigo-500">{requests.length} new requests</Badge>
          )}
        </div>

        {/* Search */}
        <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl mb-6" data-testid="search-users-card">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                data-testid="search-users-input"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchUsers(e.target.value);
                }}
                placeholder="Search for people..."
                className="bg-zinc-800/50 border-zinc-700 pl-10 rounded-xl"
              />
            </div>

            {/* Search Results */}
            {searchQuery && (
              <div className="mt-4">
                {searching ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
                  </div>
                ) : searchResults.length === 0 ? (
                  <p className="text-center text-zinc-500 py-4">No users found</p>
                ) : (
                  <div className="space-y-2">
                    {searchResults.map((searchUser) => (
                      <div key={searchUser.id} className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-xl">
                        <Link to={`/profile/${searchUser.id}`} className="flex items-center gap-3 group">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={searchUser.avatar} />
                            <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                              {searchUser.name?.[0]?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                              {searchUser.name}
                            </p>
                            <p className="text-xs text-zinc-500">{searchUser.email}</p>
                          </div>
                        </Link>
                        
                        {friends.some(f => f.id === searchUser.id) ? (
                          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                            <UserCheck className="w-3 h-3 mr-1" /> Friends
                          </Badge>
                        ) : searchUser.friendRequestSent ? (
                          <Badge className="bg-zinc-700 text-zinc-300">Requested</Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => sendFriendRequest(searchUser.id)}
                            className="bg-indigo-500 hover:bg-indigo-600"
                            data-testid={`add-friend-${searchUser.id}`}
                          >
                            <UserPlus className="w-4 h-4 mr-1" /> Add
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-zinc-900/50 p-1 rounded-xl mb-6">
            <TabsTrigger value="friends" className="rounded-lg data-[state=active]:bg-indigo-500">
              My Friends ({friends.length})
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg data-[state=active]:bg-indigo-500">
              Requests {requests.length > 0 && `(${requests.length})`}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="friends">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
              </div>
            ) : friends.length === 0 ? (
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400">No friends yet</p>
                  <p className="text-sm text-zinc-500 mt-1">Search for people to connect with!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map((friend) => (
                  <Card key={friend.id} className="bg-zinc-900/50 border-zinc-800 rounded-2xl" data-testid={`friend-${friend.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <Link to={`/profile/${friend.id}`} className="flex items-center gap-3 group">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={friend.avatar} />
                            <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                              {friend.name?.[0]?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                              {friend.name}
                            </p>
                            <p className="text-xs text-zinc-500">{friend.email}</p>
                          </div>
                        </Link>
                        <div className="flex gap-2">
                          <Link to={`/messages/${friend.id}`}>
                            <Button size="icon" variant="outline" className="border-zinc-700 text-zinc-400 hover:text-white">
                              <MessageCircle className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => removeFriend(friend.id)}
                            className="border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-500/50"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="requests">
            {requests.length === 0 ? (
              <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
                <CardContent className="p-8 text-center">
                  <UserPlus className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400">No pending requests</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {requests.map((request) => (
                  <Card key={request.id} className="bg-zinc-900/50 border-zinc-800 rounded-2xl" data-testid={`request-${request.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <Link to={`/profile/${request.id}`} className="flex items-center gap-3 group">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={request.avatar} />
                            <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                              {request.name?.[0]?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                              {request.name}
                            </p>
                            <p className="text-sm text-zinc-500">wants to be your friend</p>
                          </div>
                        </Link>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => acceptRequest(request.id)}
                            className="bg-emerald-500 hover:bg-emerald-600"
                            data-testid={`accept-${request.id}`}
                          >
                            <Check className="w-4 h-4 mr-1" /> Accept
                          </Button>
                          <Button
                            onClick={() => rejectRequest(request.id)}
                            variant="outline"
                            className="border-zinc-700 text-zinc-400"
                            data-testid={`reject-${request.id}`}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default FriendsPage;
