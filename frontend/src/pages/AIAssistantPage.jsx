import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Bot, User, Send, Loader2, Image, Code, MessageSquare, Sparkles, Plus, Trash2, Flame, Copy, Check, Download, Coffee } from "lucide-react";

const AIAssistantPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState("text");
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [progress, setProgress] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchSessions();
    fetchProgress();
    startNewSession();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchSessions = async () => {
    try {
      const res = await apiClient.get("/ai/sessions");
      setSessions(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchProgress = async () => {
    try {
      const res = await apiClient.get("/ai/progress");
      setProgress(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const startNewSession = () => {
    const newId = `${user?.id}-${Date.now()}`;
    setSessionId(newId);
    setMessages([]);
  };

  const loadSession = async (sid) => {
    try {
      const res = await apiClient.get(`/ai/history/${sid}`);
      setSessionId(sid);
      setMessages(res.data.messages.map(m => ({ ...m, id: m.id || Math.random().toString() })));
    } catch (error) {
      toast.error("Failed to load session");
    }
  };

  const deleteSession = async (sid, e) => {
    e.stopPropagation();
    try {
      await apiClient.delete(`/ai/sessions/${sid}`);
      setSessions(sessions.filter(s => s.session_id !== sid));
      if (sessionId === sid) startNewSession();
    } catch (error) {
      toast.error("Failed to delete session");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { id: Date.now().toString(), role: "user", content: input, type: activeType, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const endpoint = activeType === "image" ? "/ai/image" : "/ai/chat";
      const res = await apiClient.post(endpoint, { prompt: input, type: activeType, session_id: sessionId });
      
      const assistantMsg = { id: res.data.id, role: "assistant", content: res.data.content, type: res.data.type, media_url: res.data.media_url, created_at: res.data.created_at };
      setMessages(prev => [...prev, assistantMsg]);
      fetchSessions();
      fetchProgress();
    } catch (error) {
      toast.error(error.response?.data?.detail || "AI generation failed");
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text, id) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadImage = (dataUrl) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "ai-generated-image.png";
    link.click();
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-20 flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <aside className="w-64 border-r border-zinc-800 flex flex-col p-4 hidden md:flex">
          <Button onClick={startNewSession} className="w-full mb-4 bg-indigo-500 hover:bg-indigo-600 rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> New Chat
          </Button>

          {/* Progress Card */}
          {progress && (
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-xl mb-4">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-5 h-5 text-amber-400" />
                  <span className="text-white font-medium">{progress.streak} Day Streak</span>
                </div>
                <p className="text-xs text-zinc-500 mb-2">Today's Usage</p>
                <Progress value={Math.min((progress.progress[6]?.ai_requests || 0) * 10, 100)} className="h-2 bg-zinc-800" />
                <p className="text-xs text-zinc-400 mt-1">{progress.progress[6]?.ai_requests || 0} requests</p>
              </CardContent>
            </Card>
          )}

          <p className="text-xs text-zinc-500 mb-2 px-2">Recent Chats</p>
          <div className="flex-1 overflow-auto space-y-1">
            {sessions.map((s) => (
              <div key={s.session_id} onClick={() => loadSession(s.session_id)}
                className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer ${sessionId === s.session_id ? "bg-indigo-500/10 border border-indigo-500/30" : "hover:bg-zinc-800/50"}`}>
                <span className="text-sm text-zinc-400 truncate flex-1">{s.last_message}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={(e) => deleteSession(s.session_id, e)}>
                  <Trash2 className="w-3 h-3 text-zinc-500" />
                </Button>
              </div>
            ))}
          </div>

          <a href="https://buymeacoffee.com/sujansijapati" target="_blank" rel="noopener noreferrer"
            className="mt-4 flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 hover:bg-amber-500/20 transition-all text-sm">
            <Coffee className="w-4 h-4" /> Support Me
          </a>
        </aside>

        {/* Main Chat */}
        <main className="flex-1 flex flex-col">
          <div className="flex-1 overflow-auto p-6">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center mb-6">
                  <Bot className="w-10 h-10 text-indigo-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">AI Assistant</h2>
                <p className="text-zinc-500 max-w-md mb-8">Generate text, code, or images. What would you like to create?</p>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  {[
                    { type: "text", label: "Write something", prompt: "Write a short poem about coding" },
                    { type: "code", label: "Generate code", prompt: "Write a Python function to reverse a string" },
                    { type: "image", label: "Create image", prompt: "A futuristic city at sunset" },
                    { type: "text", label: "Explain a concept", prompt: "Explain what an API is in simple terms" }
                  ].map((ex) => (
                    <Button key={ex.label} variant="outline" className="justify-start border-zinc-700 text-zinc-300"
                      onClick={() => { setActiveType(ex.type); setInput(ex.prompt); }}>
                      {ex.type === "code" ? <Code className="w-4 h-4 mr-2" /> : ex.type === "image" ? <Image className="w-4 h-4 mr-2" /> : <MessageSquare className="w-4 h-4 mr-2" />}
                      {ex.label}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6 max-w-3xl mx-auto">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                    <Avatar className={`w-8 h-8 ${msg.role === "user" ? "bg-indigo-500" : "bg-gradient-to-br from-purple-500 to-pink-500"}`}>
                      <AvatarFallback className="text-white text-sm">
                        {msg.role === "user" ? user?.name?.[0] : <Bot className="w-4 h-4" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`flex-1 max-w-[80%] ${msg.role === "user" ? "text-right" : ""}`}>
                      <Card className={`inline-block ${msg.role === "user" ? "bg-indigo-500/20 border-indigo-500/30" : "bg-zinc-800/50 border-zinc-700"} rounded-2xl`}>
                        <CardContent className="p-4">
                          <p className="text-sm text-zinc-200 whitespace-pre-wrap">{msg.content}</p>
                          {msg.media_url && msg.type === "image" && (
                            <div className="mt-3 relative group">
                              <img src={msg.media_url} alt="Generated" className="rounded-xl max-w-full max-h-[400px]" />
                              <Button variant="secondary" size="sm" className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100"
                                onClick={() => downloadImage(msg.media_url)}>
                                <Download className="w-4 h-4 mr-1" /> Download
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                      {msg.role === "assistant" && msg.type !== "image" && (
                        <Button variant="ghost" size="icon" className="h-6 w-6 mt-1" onClick={() => copyText(msg.content, msg.id)}>
                          {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-500" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-zinc-800">
            <div className="max-w-3xl mx-auto">
              <Tabs value={activeType} onValueChange={setActiveType} className="mb-3">
                <TabsList className="bg-zinc-900/50 p-1 rounded-xl">
                  <TabsTrigger value="text" className="rounded-lg data-[state=active]:bg-indigo-500">
                    <MessageSquare className="w-4 h-4 mr-2" /> Text
                  </TabsTrigger>
                  <TabsTrigger value="code" className="rounded-lg data-[state=active]:bg-emerald-500">
                    <Code className="w-4 h-4 mr-2" /> Code
                  </TabsTrigger>
                  <TabsTrigger value="image" className="rounded-lg data-[state=active]:bg-pink-500">
                    <Image className="w-4 h-4 mr-2" /> Image
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <form onSubmit={handleSubmit} className="flex gap-3">
                <Input value={input} onChange={(e) => setInput(e.target.value)} disabled={loading}
                  placeholder={activeType === "code" ? "Describe the code you need..." : activeType === "image" ? "Describe the image..." : "Ask me anything..."}
                  className="flex-1 bg-zinc-900/50 border-zinc-700 rounded-xl py-6" />
                <Button type="submit" disabled={loading || !input.trim()}
                  className={`px-6 rounded-xl ${activeType === "code" ? "bg-emerald-500 hover:bg-emerald-600" : activeType === "image" ? "bg-pink-500 hover:bg-pink-600" : "bg-indigo-500 hover:bg-indigo-600"}`}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </Button>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AIAssistantPage;
