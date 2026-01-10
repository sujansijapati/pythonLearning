import { useState, useEffect, useRef } from "react";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Bot, Send, Loader2, Image, Code, MessageSquare, Plus, Copy, Check, Download, Video } from "lucide-react";

const AIAssistantPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeType, setActiveType] = useState("text");
  const [copiedId, setCopiedId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = { 
      id: Date.now().toString(), 
      role: "user", 
      content: input, 
      type: activeType, 
      created_at: new Date().toISOString() 
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await apiClient.post("/ai/generate", { 
        prompt: input, 
        type: activeType 
      });
      
      const assistantMsg = { 
        id: Date.now().toString() + "-ai", 
        role: "assistant", 
        content: res.data.content, 
        type: res.data.type, 
        media_url: res.data.media_url, 
        created_at: new Date().toISOString() 
      };
      setMessages(prev => [...prev, assistantMsg]);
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
    toast.success("Copied to clipboard");
  };

  const downloadMedia = (dataUrl, type) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = type === "video" ? "ai-generated-video.mp4" : "ai-generated-image.png";
    link.click();
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-20 flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <aside className="w-64 border-r border-zinc-800 flex flex-col p-4 hidden md:flex">
          <Button onClick={clearChat} className="w-full mb-4 bg-indigo-500 hover:bg-indigo-600 rounded-xl" data-testid="new-chat-btn">
            <Plus className="w-4 h-4 mr-2" /> New Chat
          </Button>

          <Card className="bg-zinc-900/50 border-zinc-800 rounded-xl mb-4">
            <CardContent className="p-4">
              <h3 className="text-white font-medium mb-2">AI Capabilities</h3>
              <ul className="text-sm text-zinc-400 space-y-2">
                <li className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-400" /> Text Generation
                </li>
                <li className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-emerald-400" /> Code Generation
                </li>
                <li className="flex items-center gap-2">
                  <Image className="w-4 h-4 text-pink-400" /> Image Creation
                </li>
                <li className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-amber-400" /> Video Generation
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-500/30 rounded-xl">
            <CardContent className="p-4">
              <h3 className="text-indigo-400 font-medium mb-2">No Limits!</h3>
              <p className="text-xs text-zinc-400">
                Generate as much content as you want. No usage restrictions on AI features.
              </p>
            </CardContent>
          </Card>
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
                <p className="text-zinc-500 max-w-md mb-8">Generate text, code, images, or videos. No limits - create as much as you want!</p>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  {[
                    { type: "text", label: "Write something", prompt: "Write a short poem about technology" },
                    { type: "code", label: "Generate code", prompt: "Write a Python function to reverse a string" },
                    { type: "image", label: "Create image", prompt: "A futuristic city at sunset with flying cars" },
                    { type: "video", label: "Generate video", prompt: "A cat playing piano in a jazz club" }
                  ].map((ex) => (
                    <Button key={ex.label} variant="outline" className="justify-start border-zinc-700 text-zinc-300"
                      onClick={() => { setActiveType(ex.type); setInput(ex.prompt); }}>
                      {ex.type === "code" ? <Code className="w-4 h-4 mr-2" /> : 
                       ex.type === "image" ? <Image className="w-4 h-4 mr-2" /> : 
                       ex.type === "video" ? <Video className="w-4 h-4 mr-2" /> :
                       <MessageSquare className="w-4 h-4 mr-2" />}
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
                          {msg.media_url && (msg.type === "image" || msg.type === "video") && (
                            <div className="mt-3 relative group">
                              {msg.type === "image" ? (
                                <img src={msg.media_url} alt="Generated" className="rounded-xl max-w-full max-h-[400px]" />
                              ) : (
                                <video src={msg.media_url} controls className="rounded-xl max-w-full max-h-[400px]" />
                              )}
                              <Button variant="secondary" size="sm" className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100"
                                onClick={() => downloadMedia(msg.media_url, msg.type)}>
                                <Download className="w-4 h-4 mr-1" /> Download
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                      {msg.role === "assistant" && !msg.media_url && (
                        <Button variant="ghost" size="icon" className="h-6 w-6 mt-1" onClick={() => copyText(msg.content, msg.id)}>
                          {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-500" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-4">
                    <Avatar className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500">
                      <AvatarFallback><Bot className="w-4 h-4 text-white" /></AvatarFallback>
                    </Avatar>
                    <Card className="bg-zinc-800/50 border-zinc-700 rounded-2xl">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                          <span className="text-sm text-zinc-400">
                            {activeType === "video" ? "Generating video (this may take a minute)..." : "Generating..."}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-zinc-800">
            <div className="max-w-3xl mx-auto">
              <Tabs value={activeType} onValueChange={setActiveType} className="mb-3">
                <TabsList className="bg-zinc-900/50 p-1 rounded-xl">
                  <TabsTrigger value="text" className="rounded-lg data-[state=active]:bg-indigo-500" data-testid="tab-text">
                    <MessageSquare className="w-4 h-4 mr-2" /> Text
                  </TabsTrigger>
                  <TabsTrigger value="code" className="rounded-lg data-[state=active]:bg-emerald-500" data-testid="tab-code">
                    <Code className="w-4 h-4 mr-2" /> Code
                  </TabsTrigger>
                  <TabsTrigger value="image" className="rounded-lg data-[state=active]:bg-pink-500" data-testid="tab-image">
                    <Image className="w-4 h-4 mr-2" /> Image
                  </TabsTrigger>
                  <TabsTrigger value="video" className="rounded-lg data-[state=active]:bg-amber-500" data-testid="tab-video">
                    <Video className="w-4 h-4 mr-2" /> Video
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <form onSubmit={handleSubmit} className="flex gap-3">
                <Input 
                  data-testid="ai-prompt-input"
                  value={input} 
                  onChange={(e) => setInput(e.target.value)} 
                  disabled={loading}
                  placeholder={
                    activeType === "code" ? "Describe the code you need..." : 
                    activeType === "image" ? "Describe the image..." : 
                    activeType === "video" ? "Describe the video..." : 
                    "Ask me anything..."
                  }
                  className="flex-1 bg-zinc-900/50 border-zinc-700 rounded-xl py-6" 
                />
                <Button 
                  data-testid="ai-submit-btn"
                  type="submit" 
                  disabled={loading || !input.trim()}
                  className={`px-6 rounded-xl ${
                    activeType === "code" ? "bg-emerald-500 hover:bg-emerald-600" : 
                    activeType === "image" ? "bg-pink-500 hover:bg-pink-600" : 
                    activeType === "video" ? "bg-amber-500 hover:bg-amber-600" :
                    "bg-indigo-500 hover:bg-indigo-600"
                  }`}
                >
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
