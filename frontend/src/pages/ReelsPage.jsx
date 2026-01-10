import { useState, useEffect, useRef } from "react";
import { useAuth, apiClient } from "@/App";
import { useTheme } from "@/contexts/ThemeContext";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { 
  Film, Heart, MessageCircle, Share2, Volume2, VolumeX, 
  Play, Pause, Plus, Loader2, ChevronUp, ChevronDown, Music
} from "lucide-react";

const ReelsPage = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const videoRefs = useRef({});
  const containerRef = useRef(null);

  useEffect(() => {
    fetchReels();
  }, []);

  useEffect(() => {
    // Play current video, pause others
    Object.keys(videoRefs.current).forEach((key) => {
      const video = videoRefs.current[key];
      if (video) {
        if (parseInt(key) === currentIndex && playing) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
  }, [currentIndex, playing]);

  const fetchReels = async () => {
    try {
      const res = await apiClient.get("/reels");
      setReels(res.data);
    } catch (error) {
      console.error(error);
      // Demo reels if no data
      setReels([
        { id: "1", user_name: "Demo User", user_avatar: null, video_url: null, caption: "Check out this cool reel! 🎬", likes: 124, comments: 12, music: "Trending Sound" },
        { id: "2", user_name: "Creator", user_avatar: null, video_url: null, caption: "Amazing content here! ✨", likes: 89, comments: 5, music: "Original Audio" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const likeReel = async (reelId) => {
    try {
      await apiClient.post(`/reels/${reelId}/like`);
      setReels(reels.map(r => r.id === reelId ? { ...r, liked: !r.liked, likes: r.liked ? r.likes - 1 : r.likes + 1 } : r));
    } catch (error) {
      console.error(error);
    }
  };

  const handleScroll = (direction) => {
    if (direction === "up" && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (direction === "down" && currentIndex < reels.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowUp") handleScroll("up");
    if (e.key === "ArrowDown") handleScroll("down");
    if (e.key === " ") { e.preventDefault(); setPlaying(!playing); }
    if (e.key === "m") setMuted(!muted);
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, playing, muted]);

  if (loading) {
    return (
      <div className={`min-h-screen ${theme === "dark" ? "bg-[#09090b]" : "bg-gray-50"}`}>
        <Navigation />
        <div className="flex items-center justify-center h-[calc(100vh-56px)] pt-14">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme === "dark" ? "bg-black" : "bg-gray-900"}`}>
      <Navigation />

      <div className="pt-14 h-[calc(100vh-56px)] flex items-center justify-center" ref={containerRef}>
        {reels.length === 0 ? (
          <div className="text-center">
            <Film className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
            <p className="text-white text-xl mb-2">No Reels Yet</p>
            <p className="text-zinc-500">Be the first to create a reel!</p>
            <Button className="mt-4 bg-indigo-500 hover:bg-indigo-600 rounded-full">
              <Plus className="w-4 h-4 mr-2" /> Create Reel
            </Button>
          </div>
        ) : (
          <div className="relative w-full max-w-md h-full max-h-[calc(100vh-80px)] mx-auto">
            {/* Reel Content */}
            {reels.map((reel, index) => (
              <div
                key={reel.id}
                className={`absolute inset-0 transition-transform duration-300 ${
                  index === currentIndex ? "translate-y-0 opacity-100" : 
                  index < currentIndex ? "-translate-y-full opacity-0" : "translate-y-full opacity-0"
                }`}
              >
                <div className="relative w-full h-full rounded-2xl overflow-hidden bg-zinc-900">
                  {/* Video/Image Placeholder */}
                  {reel.video_url ? (
                    <video
                      ref={(el) => videoRefs.current[index] = el}
                      src={reel.video_url}
                      className="w-full h-full object-cover"
                      loop
                      muted={muted}
                      playsInline
                      onClick={() => setPlaying(!playing)}
                    />
                  ) : (
                    <div 
                      className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 cursor-pointer"
                      onClick={() => setPlaying(!playing)}
                    >
                      <div className="text-center text-white">
                        <Film className="w-20 h-20 mx-auto mb-4 opacity-50" />
                        <p className="text-lg font-medium">{reel.caption}</p>
                      </div>
                    </div>
                  )}

                  {/* Play/Pause Overlay */}
                  {!playing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Play className="w-16 h-16 text-white" />
                    </div>
                  )}

                  {/* Bottom Info */}
                  <div className="absolute bottom-0 left-0 right-16 p-4 bg-gradient-to-t from-black/80 to-transparent">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-10 h-10 border-2 border-white">
                        <AvatarImage src={reel.user_avatar} />
                        <AvatarFallback className="bg-indigo-500 text-white">
                          {reel.user_name?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-white font-semibold">{reel.user_name}</p>
                      </div>
                      <Button size="sm" variant="outline" className="ml-2 rounded-full border-white text-white hover:bg-white/20">
                        Follow
                      </Button>
                    </div>
                    <p className="text-white text-sm mb-2">{reel.caption}</p>
                    {reel.music && (
                      <div className="flex items-center gap-2 text-white/70 text-xs">
                        <Music className="w-3 h-3" />
                        <span className="truncate">{reel.music}</span>
                      </div>
                    )}
                  </div>

                  {/* Side Actions */}
                  <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5">
                    <button onClick={() => likeReel(reel.id)} className="flex flex-col items-center gap-1">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${reel.liked ? "bg-red-500" : "bg-zinc-800/80"}`}>
                        <Heart className={`w-6 h-6 ${reel.liked ? "text-white fill-white" : "text-white"}`} />
                      </div>
                      <span className="text-white text-xs">{reel.likes}</span>
                    </button>
                    
                    <button className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 rounded-full bg-zinc-800/80 flex items-center justify-center">
                        <MessageCircle className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-white text-xs">{reel.comments}</span>
                    </button>
                    
                    <button className="flex flex-col items-center gap-1">
                      <div className="w-12 h-12 rounded-full bg-zinc-800/80 flex items-center justify-center">
                        <Share2 className="w-6 h-6 text-white" />
                      </div>
                      <span className="text-white text-xs">Share</span>
                    </button>

                    <button onClick={() => setMuted(!muted)}>
                      <div className="w-12 h-12 rounded-full bg-zinc-800/80 flex items-center justify-center">
                        {muted ? <VolumeX className="w-6 h-6 text-white" /> : <Volume2 className="w-6 h-6 text-white" />}
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {/* Navigation Arrows */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleScroll("up")}
                disabled={currentIndex === 0}
                className="rounded-full bg-zinc-800/50 text-white hover:bg-zinc-700/50 disabled:opacity-30"
              >
                <ChevronUp className="w-6 h-6" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleScroll("down")}
                disabled={currentIndex === reels.length - 1}
                className="rounded-full bg-zinc-800/50 text-white hover:bg-zinc-700/50 disabled:opacity-30"
              >
                <ChevronDown className="w-6 h-6" />
              </Button>
            </div>

            {/* Progress Indicators */}
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-1">
              {reels.map((_, index) => (
                <div
                  key={index}
                  className={`w-1 h-4 rounded-full transition-all ${index === currentIndex ? "bg-white" : "bg-white/30"}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReelsPage;
