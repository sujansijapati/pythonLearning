import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Bot, 
  User,
  Send,
  Loader2,
  Image,
  Video,
  Code,
  MessageSquare,
  Sparkles,
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  Zap,
  Clock
} from "lucide-react";
import { toast } from "sonner";

const AIAssistantPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState("text");
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [videoJobs, setVideoJobs] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    fetchSessions();
    // Start a new session by default
    startNewSession();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Poll for video job status
  useEffect(() => {
    const pendingJobs = Object.entries(videoJobs).filter(([_, status]) => status === "processing");
    if (pendingJobs.length === 0) return;

    const interval = setInterval(async () => {
      for (const [jobId] of pendingJobs) {
        try {
          const response = await apiClient.get(`/ai/video/${jobId}/status`);
          if (response.data.status === "completed") {
            setVideoJobs(prev => ({ ...prev, [jobId]: "completed" }));
            setMessages(prev => prev.map(msg => 
              msg.jobId === jobId 
                ? { ...msg, media_url: response.data.video_url, content: "Video generated successfully!" }
                : msg
            ));
            toast.success("Video generated successfully!");
          } else if (response.data.status === "failed") {
            setVideoJobs(prev => ({ ...prev, [jobId]: "failed" }));
            setMessages(prev => prev.map(msg =>
              msg.jobId === jobId
                ? { ...msg, content: `Video generation failed: ${response.data.error}`, error: true }
                : msg
            ));
            toast.error("Video generation failed");
          }
        } catch (error) {
          console.error("Error checking video status:", error);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [videoJobs]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchSessions = async () => {
    try {
      const response = await apiClient.get("/ai/sessions");
      setSessions(response.data);
    } catch (error) {
      console.error("Error fetching sessions:", error);
    }
  };

  const startNewSession = () => {
    const newSessionId = `${user?.id}-${Date.now()}`;
    setSessionId(newSessionId);
    setMessages([]);
    setInput("");
  };

  const loadSession = async (sid) => {
    try {
      const response = await apiClient.get(`/ai/history/${sid}`);
      setSessionId(sid);
      setMessages(response.data.messages.map(m => ({
        ...m,
        id: m.id || Math.random().toString()
      })));
    } catch (error) {
      toast.error("Failed to load session");
    }
  };

  const deleteSession = async (sid, e) => {
    e.stopPropagation();
    try {
      await apiClient.delete(`/ai/sessions/${sid}`);
      setSessions(sessions.filter(s => s.session_id !== sid));
      if (sessionId === sid) {
        startNewSession();
      }
      toast.success("Session deleted");
    } catch (error) {
      toast.error("Failed to delete session");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      type: activeType,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      let endpoint = "/ai/chat";
      if (activeType === "image") endpoint = "/ai/image";
      else if (activeType === "video") endpoint = "/ai/video";

      const response = await apiClient.post(endpoint, {
        prompt: input,
        type: activeType,
        session_id: sessionId
      });

      const assistantMessage = {
        id: response.data.id,
        role: "assistant",
        content: response.data.content,
        type: response.data.type,
        media_url: response.data.media_url,
        created_at: response.data.created_at,
        jobId: activeType === "video" ? response.data.id : null
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (activeType === "video") {
        setVideoJobs(prev => ({ ...prev, [response.data.id]: "processing" }));
      }

      fetchSessions();
    } catch (error) {
      toast.error(error.response?.data?.detail || "AI generation failed");
      setMessages(prev => prev.slice(0, -1)); // Remove optimistic user message on error
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const copyToClipboard = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success("Copied to clipboard");
    } catch (error) {
      toast.error("Failed to copy");
    }
  };

  const downloadImage = (dataUrl, filename) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename || "generated-image.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "image": return <Image className="w-4 h-4" />;
      case "video": return <Video className="w-4 h-4" />;
      case "code": return <Code className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "image": return "text-pink-400 bg-pink-500/10";
      case "video": return "text-purple-400 bg-purple-500/10";
      case "code": return "text-emerald-400 bg-emerald-500/10";
      default: return "text-indigo-400 bg-indigo-500/10";
    }
  };

  const formatCode = (content) => {
    // Simple code block detection and formatting
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: "text", content: content.slice(lastIndex, match.index) });
      }
      parts.push({ type: "code", language: match[1] || "plaintext", content: match[2] });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push({ type: "text", content: content.slice(lastIndex) });
    }

    return parts.length > 0 ? parts : [{ type: "text", content }];
  };

  const renderMessage = (message) => {
    const isUser = message.role === "user";
    const formattedContent = formatCode(message.content);

    return (
      <div
        key={message.id}
        data-testid={`message-${message.id}`}
        className={`flex gap-4 ${isUser ? "flex-row-reverse" : ""}`}
      >
        <Avatar className={`w-8 h-8 flex-shrink-0 ${isUser ? "bg-indigo-500" : "bg-gradient-to-br from-purple-500 to-pink-500"}`}>
          <AvatarFallback className="text-white text-sm">
            {isUser ? user?.name?.[0] : <Bot className="w-4 h-4" />}
          </AvatarFallback>
        </Avatar>

        <div className={`flex-1 max-w-[80%] ${isUser ? "text-right" : ""}`}>
          <div className="flex items-center gap-2 mb-1">
            {!isUser && (
              <Badge variant="outline" className={`text-xs ${getTypeColor(message.type)}`}>
                {getTypeIcon(message.type)}
                <span className="ml-1 capitalize">{message.type}</span>
              </Badge>
            )}
          </div>

          <Card className={`inline-block ${isUser ? "bg-indigo-500/20 border-indigo-500/30" : "bg-zinc-800/50 border-zinc-700"} rounded-2xl`}>
            <CardContent className="p-4">
              {/* Text/Code content */}
              {formattedContent.map((part, idx) => (
                <div key={idx}>
                  {part.type === "code" ? (
                    <div className="relative my-2">
                      <div className="flex items-center justify-between bg-zinc-900 px-3 py-1.5 rounded-t-lg border-b border-zinc-700">
                        <span className="text-xs text-zinc-400">{part.language}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => copyToClipboard(part.content, `${message.id}-${idx}`)}
                        >
                          {copiedId === `${message.id}-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 text-zinc-400" />
                          )}
                        </Button>
                      </div>
                      <pre className="bg-zinc-900 p-3 rounded-b-lg overflow-x-auto">
                        <code className="text-sm text-zinc-200 font-mono">{part.content}</code>
                      </pre>
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-200 whitespace-pre-wrap">{part.content}</p>
                  )}
                </div>
              ))}

              {/* Image */}
              {message.media_url && message.type === "image" && (
                <div className="mt-3 relative group">
                  <img
                    src={message.media_url}
                    alt="Generated"
                    className="rounded-xl max-w-full max-h-[400px] object-contain"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => downloadImage(message.media_url, `ai-image-${message.id}.png`)}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              )}

              {/* Video */}
              {message.type === "video" && (
                <div className="mt-3">
                  {message.media_url ? (
                    <video
                      src={message.media_url}
                      controls
                      className="rounded-xl max-w-full"
                    />
                  ) : videoJobs[message.jobId] === "processing" ? (
                    <div className="flex items-center gap-3 p-4 bg-zinc-900/50 rounded-xl">
                      <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                      <div>
                        <p className="text-sm text-zinc-300">Generating video...</p>
                        <p className="text-xs text-zinc-500">This may take 2-5 minutes</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Error state */}
              {message.error && (
                <p className="text-sm text-red-400 mt-2">{message.content}</p>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-zinc-600">
              {new Date(message.created_at).toLocaleTimeString()}
            </span>
            {!isUser && message.type === "text" && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 hover:opacity-100"
                onClick={() => copyToClipboard(message.content, message.id)}
              >
                {copiedId === message.id ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3 text-zinc-500" />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 flex flex-col">
        <div className="p-4 border-b border-zinc-800">
          <Button
            data-testid="back-to-dashboard-btn"
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="w-full justify-start text-zinc-400 hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <Button
            data-testid="new-chat-btn"
            onClick={startNewSession}
            className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1">
            {sessions.map((session) => (
              <div
                key={session.session_id}
                data-testid={`session-${session.session_id}`}
                onClick={() => loadSession(session.session_id)}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                  sessionId === session.session_id
                    ? "bg-indigo-500/10 border border-indigo-500/30"
                    : "hover:bg-zinc-800/50"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`${getTypeColor(session.last_type)} p-1 rounded`}>
                      {getTypeIcon(session.last_type)}
                    </span>
                    <span className="text-sm text-zinc-300 truncate">
                      {session.last_message}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-3 h-3 text-zinc-600" />
                    <span className="text-xs text-zinc-600">
                      {new Date(session.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100"
                  onClick={(e) => deleteSession(session.session_id, e)}
                >
                  <Trash2 className="w-4 h-4 text-zinc-500 hover:text-red-400" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="glass-heavy px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">AI Assistant</h1>
              <p className="text-xs text-zinc-500">Generate text, images, videos & code</p>
            </div>
          </div>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1 p-6">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center mb-6">
                <Bot className="w-10 h-10 text-indigo-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">How can I help you today?</h2>
              <p className="text-zinc-500 max-w-md mb-8">
                I can generate text, write code, create images, and even produce videos. Just type your prompt below!
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-lg">
                {[
                  { type: "text", label: "Write a story", prompt: "Write a short sci-fi story about AI" },
                  { type: "code", label: "Generate code", prompt: "Write a Python function to sort a list" },
                  { type: "image", label: "Create an image", prompt: "A futuristic city at sunset" },
                  { type: "video", label: "Make a video", prompt: "A cat playing piano in a jazz club" }
                ].map((example) => (
                  <Button
                    key={example.type}
                    variant="outline"
                    className="justify-start gap-2 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                    onClick={() => {
                      setActiveType(example.type);
                      setInput(example.prompt);
                    }}
                  >
                    {getTypeIcon(example.type)}
                    {example.label}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 max-w-4xl mx-auto">
              {messages.map(renderMessage)}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-zinc-800 glass-heavy">
          <div className="max-w-4xl mx-auto">
            {/* Type Selector */}
            <Tabs value={activeType} onValueChange={setActiveType} className="mb-3">
              <TabsList className="bg-zinc-900/50 p-1 rounded-xl">
                <TabsTrigger
                  value="text"
                  data-testid="type-text"
                  className="rounded-lg data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Text
                </TabsTrigger>
                <TabsTrigger
                  value="code"
                  data-testid="type-code"
                  className="rounded-lg data-[state=active]:bg-emerald-500 data-[state=active]:text-white"
                >
                  <Code className="w-4 h-4 mr-2" />
                  Code
                </TabsTrigger>
                <TabsTrigger
                  value="image"
                  data-testid="type-image"
                  className="rounded-lg data-[state=active]:bg-pink-500 data-[state=active]:text-white"
                >
                  <Image className="w-4 h-4 mr-2" />
                  Image
                </TabsTrigger>
                <TabsTrigger
                  value="video"
                  data-testid="type-video"
                  className="rounded-lg data-[state=active]:bg-purple-500 data-[state=active]:text-white"
                >
                  <Video className="w-4 h-4 mr-2" />
                  Video
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="flex gap-3">
              <Input
                ref={inputRef}
                data-testid="ai-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  activeType === "text" ? "Ask me anything..." :
                  activeType === "code" ? "Describe the code you need..." :
                  activeType === "image" ? "Describe the image you want..." :
                  "Describe the video you want..."
                }
                className="flex-1 bg-zinc-900/50 border-zinc-700 focus:border-indigo-500 rounded-xl py-6"
                disabled={loading}
              />
              <Button
                type="submit"
                data-testid="ai-submit-btn"
                disabled={loading || !input.trim()}
                className={`px-6 rounded-xl transition-all ${
                  activeType === "text" ? "bg-indigo-500 hover:bg-indigo-600" :
                  activeType === "code" ? "bg-emerald-500 hover:bg-emerald-600" :
                  activeType === "image" ? "bg-pink-500 hover:bg-pink-600" :
                  "bg-purple-500 hover:bg-purple-600"
                }`}
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </Button>
            </form>

            {activeType === "video" && (
              <p className="text-xs text-zinc-500 mt-2 text-center">
                Video generation takes 2-5 minutes. You can continue chatting while it generates.
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AIAssistantPage;
