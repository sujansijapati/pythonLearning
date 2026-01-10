import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Heart, MessageCircle, Send, Image, Loader2, MoreHorizontal, Trash2, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const FeedPage = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [feedType, setFeedType] = useState("all");
  const [expandedComments, setExpandedComments] = useState({});
  const [comments, setComments] = useState({});
  const [newComments, setNewComments] = useState({});
  const [loadingComments, setLoadingComments] = useState({});

  useEffect(() => {
    fetchPosts();
  }, [feedType]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/posts?feed=${feedType}`);
      setPosts(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (e) => {
    e.preventDefault();
    if (!newPost.trim()) return;

    setPosting(true);
    try {
      const res = await apiClient.post("/posts", { content: newPost });
      setPosts([res.data, ...posts]);
      setNewPost("");
      toast.success("Posted!");
    } catch (error) {
      toast.error("Failed to post");
    } finally {
      setPosting(false);
    }
  };

  const likePost = async (postId) => {
    try {
      const res = await apiClient.post(`/posts/${postId}/like`);
      setPosts(posts.map(p => p.id === postId ? { ...p, likes: res.data.likes } : p));
    } catch (error) {
      toast.error("Failed to like post");
    }
  };

  const deletePost = async (postId) => {
    try {
      await apiClient.delete(`/posts/${postId}`);
      setPosts(posts.filter(p => p.id !== postId));
      toast.success("Post deleted");
    } catch (error) {
      toast.error("Failed to delete post");
    }
  };

  const toggleComments = async (postId) => {
    if (expandedComments[postId]) {
      setExpandedComments({ ...expandedComments, [postId]: false });
      return;
    }

    setExpandedComments({ ...expandedComments, [postId]: true });
    if (!comments[postId]) {
      setLoadingComments({ ...loadingComments, [postId]: true });
      try {
        const res = await apiClient.get(`/posts/${postId}/comments`);
        setComments({ ...comments, [postId]: res.data });
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingComments({ ...loadingComments, [postId]: false });
      }
    }
  };

  const addComment = async (postId) => {
    const content = newComments[postId]?.trim();
    if (!content) return;

    try {
      const res = await apiClient.post(`/posts/${postId}/comments`, { content });
      setComments({ ...comments, [postId]: [...(comments[postId] || []), res.data] });
      setNewComments({ ...newComments, [postId]: "" });
      setPosts(posts.map(p => p.id === postId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p));
    } catch (error) {
      toast.error("Failed to add comment");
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

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-24 pb-12 px-4 max-w-2xl mx-auto">
        {/* Create Post */}
        {user && (
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl mb-6" data-testid="create-post-card">
            <CardContent className="p-4">
              <form onSubmit={createPost}>
                <div className="flex gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={user.avatar} />
                    <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                      {user.name?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <Textarea
                      data-testid="post-content-input"
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                      placeholder="What's on your mind?"
                      className="bg-zinc-800/50 border-zinc-700 rounded-xl resize-none min-h-[80px]"
                    />
                    <div className="flex justify-between items-center mt-3">
                      <Button variant="ghost" size="sm" className="text-zinc-500" type="button" data-testid="add-photo-btn">
                        <Image className="w-4 h-4 mr-2" /> Photo
                      </Button>
                      <Button
                        data-testid="create-post-btn"
                        type="submit"
                        disabled={!newPost.trim() || posting}
                        className="rounded-full bg-indigo-500 hover:bg-indigo-600 px-6"
                      >
                        {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Post"}
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Feed Filter */}
        {user && (
          <div className="flex gap-2 mb-6">
            <Button
              data-testid="feed-all-btn"
              variant={feedType === "all" ? "default" : "outline"}
              onClick={() => setFeedType("all")}
              className={feedType === "all" ? "bg-indigo-500" : "border-zinc-700 text-zinc-400"}
            >
              All Posts
            </Button>
            <Button
              data-testid="feed-friends-btn"
              variant={feedType === "friends" ? "default" : "outline"}
              onClick={() => setFeedType("friends")}
              className={feedType === "friends" ? "bg-indigo-500" : "border-zinc-700 text-zinc-400"}
            >
              Friends Only
            </Button>
          </div>
        )}

        {/* Posts */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-500">No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Card key={post.id} className="bg-zinc-900/50 border-zinc-800 rounded-2xl" data-testid={`post-${post.id}`}>
                <CardContent className="p-4">
                  {/* Post Header */}
                  <div className="flex items-start justify-between mb-3">
                    <Link to={`/profile/${post.user_id}`} className="flex items-center gap-3 group">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={post.user_avatar} />
                        <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                          {post.user_name?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                          {post.user_name}
                        </p>
                        <p className="text-xs text-zinc-500">{formatTime(post.created_at)}</p>
                      </div>
                    </Link>

                    {(post.user_id === user?.id || user?.role === "admin") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-zinc-500">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800">
                          <DropdownMenuItem
                            onClick={() => deletePost(post.id)}
                            className="text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {/* Post Content */}
                  <p className="text-zinc-200 mb-4 whitespace-pre-wrap">{post.content}</p>

                  {post.image_url && (
                    <img src={post.image_url} alt="" className="rounded-xl mb-4 max-h-96 w-full object-cover" />
                  )}

                  {/* Post Actions */}
                  <div className="flex items-center gap-4 pt-3 border-t border-zinc-800">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => likePost(post.id)}
                      className={`gap-2 ${post.likes?.includes(user?.id) ? "text-red-400" : "text-zinc-400"}`}
                      data-testid={`like-btn-${post.id}`}
                    >
                      <Heart className={`w-4 h-4 ${post.likes?.includes(user?.id) ? "fill-red-400" : ""}`} />
                      {post.likes?.length || 0}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleComments(post.id)}
                      className="gap-2 text-zinc-400"
                      data-testid={`comment-btn-${post.id}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {post.comment_count || 0}
                    </Button>
                  </div>

                  {/* Comments Section */}
                  {expandedComments[post.id] && (
                    <div className="mt-4 pt-4 border-t border-zinc-800">
                      {loadingComments[post.id] ? (
                        <div className="flex justify-center py-4">
                          <Loader2 className="w-5 h-5 animate-spin text-zinc-500" />
                        </div>
                      ) : (
                        <>
                          {comments[post.id]?.length > 0 && (
                            <div className="space-y-3 mb-4">
                              {comments[post.id].map((comment) => (
                                <div key={comment.id} className="flex gap-2">
                                  <Avatar className="w-8 h-8">
                                    <AvatarImage src={comment.user_avatar} />
                                    <AvatarFallback className="bg-zinc-700 text-xs">
                                      {comment.user_name?.[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex-1 bg-zinc-800/50 rounded-xl px-3 py-2">
                                    <p className="text-sm text-white font-medium">{comment.user_name}</p>
                                    <p className="text-sm text-zinc-300">{comment.content}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {user && (
                            <div className="flex gap-2">
                              <Avatar className="w-8 h-8">
                                <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-xs">
                                  {user.name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 flex gap-2">
                                <Input
                                  value={newComments[post.id] || ""}
                                  onChange={(e) => setNewComments({ ...newComments, [post.id]: e.target.value })}
                                  placeholder="Write a comment..."
                                  className="bg-zinc-800/50 border-zinc-700 rounded-full text-sm"
                                  onKeyDown={(e) => e.key === "Enter" && addComment(post.id)}
                                />
                                <Button
                                  size="icon"
                                  onClick={() => addComment(post.id)}
                                  disabled={!newComments[post.id]?.trim()}
                                  className="rounded-full bg-indigo-500 hover:bg-indigo-600"
                                >
                                  <Send className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedPage;
