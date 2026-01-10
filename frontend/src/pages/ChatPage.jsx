import { useState, useEffect, useRef } from "react";
import { useAuth, apiClient, API } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { Hash, Send, Users, Smile, Bot, MessageCircle, Plus, Loader2, Circle } from "lucide-react";

const REACTIONS = ["👍", "❤️", "😂", "🎉", "🔥", "👀"];

const ChatPage = () => {
  const { user } = useAuth();
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState("general");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dmUsers, setDmUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [activeDM, setActiveDM] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [showReactions, setShowReactions] = useState(null);
  const [view, setView] = useState("channels"); // channels or dms
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    fetchChannels();
    fetchDMUsers();
    fetchAllUsers();
  }, []);

  useEffect(() => {
    if (activeChannel && view === "channels") {
      fetchMessages(activeChannel);
      connectWebSocket(activeChannel);
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [activeChannel, view]);

  useEffect(() => {
    if (activeDM && view === "dms") {
      fetchDMMessages(activeDM.id);
      const dmChannel = `dm-${[user.id, activeDM.id].sort().join("-")}`;
      connectWebSocket(dmChannel);
    }
  }, [activeDM, view]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, dmMessages]);

  const fetchChannels = async () => {
    try {
      const res = await apiClient.get("/chat/channels");
      setChannels(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchMessages = async (channel) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/chat/messages/${channel}`);
      setMessages(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDMUsers = async () => {
    try {
      const res = await apiClient.get("/chat/dms");
      setDmUsers(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const res = await apiClient.get("/chat/users");
      setAllUsers(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchDMMessages = async (userId) => {
    try {
      const res = await apiClient.get(`/chat/dms/${userId}`);
      setDmMessages(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const connectWebSocket = (channel) => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    const token = localStorage.getItem("token");
    const wsUrl = API.replace("https://", "wss://").replace("http://", "ws://").replace("/api", "");
    const ws = new WebSocket(`${wsUrl}/ws/chat/${channel}?token=${token}`);

    ws.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === "message") {
        if (view === "channels") {
          setMessages(prev => [...prev, data.message]);
        }
      } else if (data.type === "dm") {
        if (view === "dms") {
          setDmMessages(prev => [...prev, data.message]);
        }
      } else if (data.type === "users") {
        setOnlineUsers(data.users);
      } else if (data.type === "typing") {
        setTypingUsers(data.users.filter(u => u !== user.name));
      } else if (data.type === "reaction") {
        setMessages(prev => prev.map(m => m.id === data.message_id ? { ...m, reactions: data.reactions } : m));
      }
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
    };

    wsRef.current = ws;

    // Ping to keep alive
    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ping" }));
      }
    }, 30000);

    return () => clearInterval(pingInterval);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    try {
      if (view === "channels") {
        await apiClient.post("/chat/messages", { channel: activeChannel, content: input });
      } else if (activeDM) {
        await apiClient.post("/chat/dms", { recipient_id: activeDM.id, content: input });
      }
      setInput("");
      stopTyping();
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  const handleTyping = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "typing", typing: true }));
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(stopTyping, 2000);
  };

  const stopTyping = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "typing", typing: false }));
    }
  };

  const addReaction = async (messageId, emoji) => {
    try {
      await apiClient.post(`/chat/messages/${messageId}/react?emoji=${emoji}`);
      setShowReactions(null);
    } catch (error) {
      toast.error("Failed to add reaction");
    }
  };

  const startDM = (targetUser) => {
    setActiveDM(targetUser);
    setView("dms");
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const renderMessage = (msg, isDM = false) => {
    const isOwn = msg.user_id === user.id || msg.sender_id === user.id;
    const isAI = msg.is_ai;
    
    return (
      <div key={msg.id} className={`group flex gap-3 py-2 px-4 hover:bg-zinc-800/30 ${isOwn ? "" : ""}`}>
        <Avatar className={`w-10 h-10 ${isAI ? "bg-gradient-to-br from-purple-500 to-pink-500" : ""}`}>
          <AvatarImage src={msg.user_avatar} />
          <AvatarFallback className={isAI ? "text-white" : "bg-indigo-500/20 text-indigo-400"}>
            {isAI ? <Bot className="w-5 h-5" /> : (msg.user_name || msg.sender_name)?.[0]?.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`font-medium ${isAI ? "text-purple-400" : "text-white"}`}>
              {msg.user_name || msg.sender_name}
            </span>
            {isAI && <Badge className="bg-purple-500/20 text-purple-400 text-xs">AI</Badge>}
            <span className="text-xs text-zinc-600">{formatTime(msg.created_at)}</span>
          </div>
          <p className="text-zinc-300 break-words">{msg.content}</p>
          
          {/* Reactions */}
          {!isDM && msg.reactions && Object.keys(msg.reactions).length > 0 && (
            <div className="flex gap-1 mt-1">
              {Object.entries(msg.reactions).map(([emoji, users]) => (
                <button key={emoji} onClick={() => addReaction(msg.id, emoji)}
                  className={`px-2 py-0.5 rounded-full text-xs flex items-center gap-1 ${users.includes(user.id) ? "bg-indigo-500/20 border border-indigo-500/50" : "bg-zinc-800 border border-zinc-700"}`}>
                  {emoji} {users.length}
                </button>
              ))}
            </div>
          )}
          
          {/* Reaction picker */}
          {!isDM && (
            <div className="relative">
              <button onClick={() => setShowReactions(showReactions === msg.id ? null : msg.id)}
                className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-zinc-300 mt-1">
                <Smile className="w-4 h-4" />
              </button>
              {showReactions === msg.id && (
                <div className="absolute left-0 top-6 flex gap-1 p-2 bg-zinc-900 border border-zinc-700 rounded-xl z-10">
                  {REACTIONS.map(emoji => (
                    <button key={emoji} onClick={() => addReaction(msg.id, emoji)}
                      className="hover:scale-125 transition-transform text-lg">{emoji}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />
      
      <div className="pt-20 flex h-[calc(100vh-80px)]">
        {/* Sidebar */}
        <aside className="w-60 border-r border-zinc-800 flex flex-col">
          {/* View Tabs */}
          <div className="p-3 border-b border-zinc-800">
            <div className="flex gap-1 bg-zinc-900/50 p-1 rounded-lg">
              <button onClick={() => setView("channels")}
                className={`flex-1 py-1.5 px-3 rounded text-sm ${view === "channels" ? "bg-indigo-500 text-white" : "text-zinc-400"}`}>
                <Hash className="w-4 h-4 inline mr-1" /> Channels
              </button>
              <button onClick={() => setView("dms")}
                className={`flex-1 py-1.5 px-3 rounded text-sm ${view === "dms" ? "bg-indigo-500 text-white" : "text-zinc-400"}`}>
                <MessageCircle className="w-4 h-4 inline mr-1" /> DMs
              </button>
            </div>
          </div>

          {view === "channels" ? (
            <ScrollArea className="flex-1 p-2">
              <p className="text-xs text-zinc-500 px-2 py-1">CHANNELS</p>
              {channels.map(ch => (
                <button key={ch.id} onClick={() => setActiveChannel(ch.name)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left ${activeChannel === ch.name ? "bg-indigo-500/10 text-indigo-400" : "text-zinc-400 hover:bg-zinc-800/50"}`}>
                  <Hash className="w-4 h-4" /> {ch.name}
                </button>
              ))}
              
              <p className="text-xs text-zinc-500 px-2 py-1 mt-4">TIP</p>
              <p className="text-xs text-zinc-600 px-2">Type <code className="bg-zinc-800 px-1 rounded">@ai</code> or <code className="bg-zinc-800 px-1 rounded">/ai</code> to ask AI</p>
            </ScrollArea>
          ) : (
            <ScrollArea className="flex-1 p-2">
              <p className="text-xs text-zinc-500 px-2 py-1">DIRECT MESSAGES</p>
              {dmUsers.map(dm => (
                <button key={dm.user.id} onClick={() => startDM(dm.user)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left ${activeDM?.id === dm.user.id ? "bg-indigo-500/10 text-indigo-400" : "text-zinc-400 hover:bg-zinc-800/50"}`}>
                  <Avatar className="w-6 h-6">
                    <AvatarFallback className="bg-zinc-700 text-xs">{dm.user.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="truncate flex-1">{dm.user.name}</span>
                </button>
              ))}
              
              <p className="text-xs text-zinc-500 px-2 py-1 mt-4">ALL USERS</p>
              {allUsers.filter(u => !dmUsers.some(d => d.user.id === u.id)).map(u => (
                <button key={u.id} onClick={() => startDM(u)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-zinc-500 hover:bg-zinc-800/50">
                  <Avatar className="w-6 h-6">
                    <AvatarFallback className="bg-zinc-800 text-xs">{u.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="truncate">{u.name}</span>
                  <Plus className="w-4 h-4 ml-auto" />
                </button>
              ))}
            </ScrollArea>
          )}
        </aside>

        {/* Main Chat */}
        <main className="flex-1 flex flex-col">
          {/* Header */}
          <header className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {view === "channels" ? (
                <>
                  <Hash className="w-5 h-5 text-zinc-500" />
                  <span className="font-medium text-white">{activeChannel}</span>
                </>
              ) : activeDM ? (
                <>
                  <Avatar className="w-6 h-6">
                    <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-xs">{activeDM.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium text-white">{activeDM.name}</span>
                </>
              ) : (
                <span className="text-zinc-500">Select a conversation</span>
              )}
            </div>
            {view === "channels" && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-zinc-500" />
                <span className="text-sm text-zinc-500">{onlineUsers.length} online</span>
              </div>
            )}
          </header>

          {/* Messages */}
          <ScrollArea className="flex-1">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-indigo-400" /></div>
            ) : (
              <div className="py-4">
                {view === "channels" ? (
                  messages.length === 0 ? (
                    <p className="text-center text-zinc-500 py-8">No messages yet. Start the conversation!</p>
                  ) : messages.map(msg => renderMessage(msg))
                ) : activeDM ? (
                  dmMessages.length === 0 ? (
                    <p className="text-center text-zinc-500 py-8">No messages yet. Say hi!</p>
                  ) : dmMessages.map(msg => renderMessage(msg, true))
                ) : (
                  <p className="text-center text-zinc-500 py-8">Select a user to start chatting</p>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Typing indicator */}
          {typingUsers.length > 0 && (
            <div className="px-4 py-1 text-xs text-zinc-500">
              {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
            </div>
          )}

          {/* Input */}
          <form onSubmit={sendMessage} className="p-4 border-t border-zinc-800">
            <div className="flex gap-3">
              <Input value={input} onChange={(e) => { setInput(e.target.value); handleTyping(); }}
                placeholder={view === "channels" ? `Message #${activeChannel}` : `Message ${activeDM?.name || ""}`}
                className="flex-1 bg-zinc-900/50 border-zinc-700 rounded-xl" />
              <Button type="submit" disabled={!input.trim()} className="rounded-xl bg-indigo-500 hover:bg-indigo-600">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </main>

        {/* Online Users Sidebar */}
        {view === "channels" && (
          <aside className="w-48 border-l border-zinc-800 p-3 hidden lg:block">
            <p className="text-xs text-zinc-500 mb-2">ONLINE — {onlineUsers.length}</p>
            <div className="space-y-2">
              {onlineUsers.map(u => (
                <div key={u.id} className="flex items-center gap-2">
                  <div className="relative">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-indigo-500/20 text-indigo-400 text-xs">{u.name?.[0]}</AvatarFallback>
                    </Avatar>
                    <Circle className="w-3 h-3 text-emerald-500 fill-emerald-500 absolute -bottom-0.5 -right-0.5" />
                  </div>
                  <span className="text-sm text-zinc-300 truncate">{u.name}</span>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
