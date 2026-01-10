import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Send, Loader2, MessageCircle, ArrowLeft } from "lucide-react";

const MessagesPage = () => {
  const { recipientId } = useParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchConversations();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (recipientId) {
      loadConversation(recipientId);
    }
  }, [recipientId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const res = await apiClient.get("/messages/conversations");
      setConversations(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadConversation = async (userId) => {
    // Clear existing poll
    if (pollRef.current) clearInterval(pollRef.current);

    try {
      // Get user info
      const userRes = await apiClient.get(`/users/${userId}`);
      setSelectedUser(userRes.data);

      // Get messages
      const msgRes = await apiClient.get(`/messages/${userId}`);
      setMessages(msgRes.data);

      // Poll for new messages
      pollRef.current = setInterval(async () => {
        try {
          const res = await apiClient.get(`/messages/${userId}`);
          setMessages(res.data);
        } catch (err) {
          console.error(err);
        }
      }, 3000);
    } catch (error) {
      toast.error("Failed to load conversation");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    setSending(true);
    try {
      const res = await apiClient.post("/messages", {
        recipient_id: selectedUser.id,
        content: newMessage
      });
      setMessages([...messages, res.data]);
      setNewMessage("");
      
      // Update conversations list
      const existingConvo = conversations.find(c => c.user.id === selectedUser.id);
      if (existingConvo) {
        setConversations(conversations.map(c => 
          c.user.id === selectedUser.id 
            ? { ...c, last_message: newMessage, last_time: new Date().toISOString() }
            : c
        ));
      } else {
        setConversations([{
          user: { id: selectedUser.id, name: selectedUser.name, avatar: selectedUser.avatar },
          last_message: newMessage,
          last_time: new Date().toISOString(),
          unread: 0
        }, ...conversations]);
      }
    } catch (error) {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = (now - date) / 1000;

    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <div className="pt-20 flex h-[calc(100vh-80px)]">
        {/* Conversations List */}
        <aside className={`w-80 border-r border-zinc-800 flex flex-col ${selectedUser ? "hidden md:flex" : "flex"}`}>
          <div className="p-4 border-b border-zinc-800">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-indigo-400" /> Messages
            </h2>
          </div>

          <ScrollArea className="flex-1">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-zinc-500">No conversations yet</p>
                <Link to="/friends">
                  <Button className="mt-3 bg-indigo-500" size="sm">Find Friends</Button>
                </Link>
              </div>
            ) : (
              <div className="p-2">
                {conversations.map((convo) => (
                  <Link
                    key={convo.user.id}
                    to={`/messages/${convo.user.id}`}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                      selectedUser?.id === convo.user.id
                        ? "bg-indigo-500/10 border border-indigo-500/30"
                        : "hover:bg-zinc-800/50"
                    }`}
                    data-testid={`conversation-${convo.user.id}`}
                  >
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={convo.user.avatar} />
                      <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                        {convo.user.name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-white font-medium truncate">{convo.user.name}</p>
                        <span className="text-xs text-zinc-500">{formatTime(convo.last_time)}</span>
                      </div>
                      <p className="text-sm text-zinc-400 truncate">{convo.last_message}</p>
                    </div>
                    {convo.unread > 0 && (
                      <Badge className="bg-indigo-500 ml-2">{convo.unread}</Badge>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </ScrollArea>
        </aside>

        {/* Chat Area */}
        <main className={`flex-1 flex flex-col ${!selectedUser ? "hidden md:flex" : "flex"}`}>
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
                <Link to="/messages" className="md:hidden">
                  <Button variant="ghost" size="icon">
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                </Link>
                <Link to={`/profile/${selectedUser.id}`} className="flex items-center gap-3 group">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={selectedUser.avatar} />
                    <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                      {selectedUser.name?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">
                      {selectedUser.name}
                    </p>
                  </div>
                </Link>
              </div>

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4 max-w-2xl mx-auto">
                  {messages.length === 0 ? (
                    <p className="text-center text-zinc-500 py-8">
                      Start a conversation with {selectedUser.name}
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const isOwn = msg.sender_id === user.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                        >
                          <div className={`max-w-[70%] ${isOwn ? "order-1" : ""}`}>
                            <div
                              className={`rounded-2xl px-4 py-2 ${
                                isOwn
                                  ? "bg-indigo-500 text-white rounded-br-sm"
                                  : "bg-zinc-800 text-zinc-200 rounded-bl-sm"
                              }`}
                            >
                              <p>{msg.content}</p>
                            </div>
                            <p className={`text-xs text-zinc-500 mt-1 ${isOwn ? "text-right" : ""}`}>
                              {formatTime(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Input */}
              <form onSubmit={sendMessage} className="p-4 border-t border-zinc-800">
                <div className="flex gap-3 max-w-2xl mx-auto">
                  <Input
                    data-testid="message-input"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-zinc-800/50 border-zinc-700 rounded-full"
                  />
                  <Button
                    data-testid="send-message-btn"
                    type="submit"
                    disabled={!newMessage.trim() || sending}
                    className="rounded-full bg-indigo-500 hover:bg-indigo-600 px-6"
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
                <p className="text-zinc-400">Select a conversation to start chatting</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default MessagesPage;
