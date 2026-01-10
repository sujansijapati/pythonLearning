import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { useTheme } from "@/contexts/ThemeContext";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Heart, MessageCircle, Send, Image, Loader2, MoreHorizontal, Trash2, X, 
  Video, Plus, Play, ChevronLeft, ChevronRight
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const FeedPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [feedType, setFeedType] = useState("all");
  const [expandedComments, setExpandedComments] = useState({});
  const [comments, setComments] = useState({});
  const [newComments, setNewComments] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [storyViewerOpen, setStoryViewerOpen] = useState(false);
  const [currentStoryUser, setCurrentStoryUser] = useState(null);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const fileInputRef = useRef(null);
  const storyInputRef = useRef(null);

  useEffect(() => {
    fetchPosts();
    fetchStories();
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

  const fetchStories = async () => {
    try {
      const res = await apiClient.get("/stories");
      setStories(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video");
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

    if (file.size > maxSize) {
      toast.error(`File too large. Max ${isVideo ? "50MB" : "10MB"}`);
      return;
    }

    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiClient.post("/posts/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setMediaPreview(res.data.url);
      setMediaType(res.data.media_type);
    } catch (error) {
      toast.error("Failed to upload media");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleStoryUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith("video");
    
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await apiClient.post("/posts/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      await apiClient.post("/stories", {
        media_url: uploadRes.data.url,
        media_type: uploadRes.data.media_type
      });
      
      toast.success("Story posted!");
      fetchStories();
    } catch (error) {
      toast.error("Failed to post story");
    } finally {
      setUploadingMedia(false);
    }
  };

  const createPost = async (e) => {
    e.preventDefault();
    if (!newPost.trim() && !mediaPreview) return;

    setPosting(true);
    try {
      const postData = { content: newPost };
      if (mediaPreview) {
        if (mediaType === "image") postData.image_url = mediaPreview;
        else postData.video_url = mediaPreview;
        postData.media_type = mediaType;
      }
      
      const res = await apiClient.post("/posts", postData);
      setPosts([res.data, ...posts]);
      setNewPost("");
      setMediaPreview(null);
      setMediaType(null);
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

  const openStoryViewer = (storyUser) => {
    setCurrentStoryUser(storyUser);
    setCurrentStoryIndex(0);
    setStoryViewerOpen(true);
    // Mark as viewed
    if (storyUser.stories[0]) {
      apiClient.post(`/stories/${storyUser.stories[0].id}/view`).catch(() => {});
    }
  };

  const nextStory = () => {
    if (currentStoryIndex < currentStoryUser.stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
      apiClient.post(`/stories/${currentStoryUser.stories[currentStoryIndex + 1].id}/view`).catch(() => {});
    } else {
      // Go to next user's story
      const currentUserIndex = stories.findIndex(s => s.user_id === currentStoryUser.user_id);
      if (currentUserIndex < stories.length - 1) {
        setCurrentStoryUser(stories[currentUserIndex + 1]);
        setCurrentStoryIndex(0);
      } else {
        setStoryViewerOpen(false);
      }
    }
  };

  const prevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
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
    <div className={`min-h-screen ${theme === "dark" ? "bg-[#09090b]" : "bg-gray-50"}`}>
      <Navigation />

      <div className="pt-20 pb-12 px-4 max-w-2xl mx-auto">
        {/* Stories */}
        {user && (
          <div className="mb-6 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {/* Add Story */}
            <div className="flex-shrink-0">
              <button 
                onClick={() => storyInputRef.current?.click()}
                className="w-20 h-28 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex flex-col items-center justify-center text-white relative overflow-hidden"
              >
                {uploadingMedia ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <>
                    <Plus className="w-8 h-8 mb-1" />
                    <span className="text-xs">Add Story</span>
                  </>
                )}
              </button>
              <input
                ref={storyInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleStoryUpload}
                className="hidden"
              />
            </div>
            
            {/* User Stories */}
            {stories.map((storyUser) => (
              <button
                key={storyUser.user_id}
                onClick={() => openStoryViewer(storyUser)}
                className="flex-shrink-0 w-20"
              >
                <div className="w-20 h-28 rounded-xl bg-zinc-800 relative overflow-hidden ring-2 ring-indigo-500 ring-offset-2 ring-offset-zinc-900">
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />
                  <Avatar className="absolute top-2 left-2 w-8 h-8 ring-2 ring-indigo-500">
                    <AvatarImage src={storyUser.user_avatar} />
                    <AvatarFallback className="bg-indigo-500 text-white text-xs">
                      {storyUser.user_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute bottom-2 left-2 right-2 text-white text-xs truncate">
                    {storyUser.user_name}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Create Post */}
        {user && (
          <Card className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl mb-6`} data-testid="create-post-card">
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
                      className={`${theme === "dark" ? "bg-zinc-800/50 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-xl resize-none min-h-[80px]`}
                    />
                    
                    {/* Media Preview */}
                    {mediaPreview && (
                      <div className="relative mt-3 rounded-xl overflow-hidden">
                        {mediaType === "image" ? (
                          <img src={mediaPreview} alt="Preview" className="max-h-60 w-auto rounded-xl" />
                        ) : (
                          <video src={mediaPreview} controls className="max-h-60 w-auto rounded-xl" />
                        )}
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          className="absolute top-2 right-2 rounded-full"
                          onClick={() => { setMediaPreview(null); setMediaType(null); }}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center mt-3">
                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingMedia}
                          className={theme === "dark" ? "text-zinc-500" : "text-gray-500"}
                        >
                          {uploadingMedia ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Image className="w-4 h-4 mr-2" />}
                          Photo
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadingMedia}
                          className={theme === "dark" ? "text-zinc-500" : "text-gray-500"}
                        >
                          <Video className="w-4 h-4 mr-2" /> Video
                        </Button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                      </div>
                      <Button
                        data-testid="create-post-btn"
                        type="submit"
                        disabled={(!newPost.trim() && !mediaPreview) || posting}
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
              className={feedType === "all" ? "bg-indigo-500" : theme === "dark" ? "border-zinc-700 text-zinc-400" : "border-gray-200"}
            >
              All Posts
            </Button>
            <Button
              data-testid="feed-friends-btn"
              variant={feedType === "friends" ? "default" : "outline"}
              onClick={() => setFeedType("friends")}
              className={feedType === "friends" ? "bg-indigo-500" : theme === "dark" ? "border-zinc-700 text-zinc-400" : "border-gray-200"}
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
            <p className={theme === "dark" ? "text-zinc-500" : "text-gray-500"}>No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <Card key={post.id} className={`${theme === "dark" ? "bg-zinc-900/50 border-zinc-800" : "bg-white border-gray-200"} rounded-2xl`} data-testid={`post-${post.id}`}>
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
                        <p className={`${theme === "dark" ? "text-white" : "text-gray-900"} font-medium group-hover:text-indigo-400 transition-colors`}>
                          {post.user_name}
                        </p>
                        <p className={`text-xs ${theme === "dark" ? "text-zinc-500" : "text-gray-500"}`}>{formatTime(post.created_at)}</p>
                      </div>
                    </Link>

                    {(post.user_id === user?.id || user?.role === "admin") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className={theme === "dark" ? "text-zinc-500" : "text-gray-500"}>
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className={theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-gray-200"}>
                          <DropdownMenuItem onClick={() => deletePost(post.id)} className="text-red-400 cursor-pointer">
                            <Trash2 className="w-4 h-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  {/* Post Content */}
                  <p className={`${theme === "dark" ? "text-zinc-200" : "text-gray-800"} mb-4 whitespace-pre-wrap`}>{post.content}</p>

                  {/* Media */}
                  {post.image_url && (
                    <img src={post.image_url} alt="" className="rounded-xl mb-4 max-h-96 w-full object-cover" />
                  )}
                  {post.video_url && (
                    <video src={post.video_url} controls className="rounded-xl mb-4 max-h-96 w-full" />
                  )}

                  {/* Post Actions */}
                  <div className={`flex items-center gap-4 pt-3 border-t ${theme === "dark" ? "border-zinc-800" : "border-gray-100"}`}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => likePost(post.id)}
                      className={`gap-2 ${post.likes?.includes(user?.id) ? "text-red-400" : theme === "dark" ? "text-zinc-400" : "text-gray-500"}`}
                      data-testid={`like-btn-${post.id}`}
                    >
                      <Heart className={`w-4 h-4 ${post.likes?.includes(user?.id) ? "fill-red-400" : ""}`} />
                      {post.likes?.length || 0}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleComments(post.id)}
                      className={`gap-2 ${theme === "dark" ? "text-zinc-400" : "text-gray-500"}`}
                      data-testid={`comment-btn-${post.id}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {post.comment_count || 0}
                    </Button>
                  </div>

                  {/* Comments Section */}
                  {expandedComments[post.id] && (
                    <div className={`mt-4 pt-4 border-t ${theme === "dark" ? "border-zinc-800" : "border-gray-100"}`}>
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
                                    <AvatarFallback className={`${theme === "dark" ? "bg-zinc-700" : "bg-gray-200"} text-xs`}>
                                      {comment.user_name?.[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className={`flex-1 ${theme === "dark" ? "bg-zinc-800/50" : "bg-gray-100"} rounded-xl px-3 py-2`}>
                                    <p className={`text-sm ${theme === "dark" ? "text-white" : "text-gray-900"} font-medium`}>{comment.user_name}</p>
                                    <p className={`text-sm ${theme === "dark" ? "text-zinc-300" : "text-gray-700"}`}>{comment.content}</p>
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
                                  className={`${theme === "dark" ? "bg-zinc-800/50 border-zinc-700" : "bg-gray-50 border-gray-200"} rounded-full text-sm`}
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

      {/* Story Viewer Dialog */}
      <Dialog open={storyViewerOpen} onOpenChange={setStoryViewerOpen}>
        <DialogContent className="max-w-lg p-0 bg-black border-none rounded-2xl overflow-hidden">
          {currentStoryUser && (
            <div className="relative h-[80vh]">
              {/* Progress bars */}
              <div className="absolute top-2 left-2 right-2 flex gap-1 z-10">
                {currentStoryUser.stories.map((_, idx) => (
                  <div key={idx} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                    <div className={`h-full bg-white ${idx <= currentStoryIndex ? "w-full" : "w-0"} transition-all duration-300`} />
                  </div>
                ))}
              </div>

              {/* Header */}
              <div className="absolute top-6 left-4 right-4 flex items-center gap-3 z-10">
                <Avatar className="w-10 h-10 ring-2 ring-white">
                  <AvatarImage src={currentStoryUser.user_avatar} />
                  <AvatarFallback className="bg-indigo-500 text-white">
                    {currentStoryUser.user_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-white font-semibold">{currentStoryUser.user_name}</p>
                  <p className="text-white/60 text-xs">{formatTime(currentStoryUser.stories[currentStoryIndex]?.created_at)}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setStoryViewerOpen(false)} className="text-white">
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {/* Story Content */}
              <div className="h-full flex items-center justify-center">
                {currentStoryUser.stories[currentStoryIndex]?.media_type === "video" ? (
                  <video
                    src={currentStoryUser.stories[currentStoryIndex]?.media_url}
                    autoPlay
                    className="max-h-full max-w-full object-contain"
                    onEnded={nextStory}
                  />
                ) : (
                  <img
                    src={currentStoryUser.stories[currentStoryIndex]?.media_url}
                    alt="Story"
                    className="max-h-full max-w-full object-contain"
                  />
                )}
              </div>

              {/* Navigation */}
              <button onClick={prevStory} className="absolute left-0 top-0 bottom-0 w-1/3" />
              <button onClick={nextStory} className="absolute right-0 top-0 bottom-0 w-2/3" />

              {/* Caption */}
              {currentStoryUser.stories[currentStoryIndex]?.caption && (
                <div className="absolute bottom-4 left-4 right-4 text-white text-center">
                  <p>{currentStoryUser.stories[currentStoryIndex].caption}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FeedPage;
