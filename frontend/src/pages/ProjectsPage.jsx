import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth, apiClient } from "@/App";
import Navigation from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  FolderKanban, Plus, Heart, MessageCircle, ExternalLink, Github, 
  Loader2, Trash2, Send
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const ProjectsPage = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProject, setNewProject] = useState({
    title: "", description: "", image_url: "", demo_url: "", github_url: "", tags: ""
  });
  const [expandedComments, setExpandedComments] = useState({});
  const [comments, setComments] = useState({});
  const [newComments, setNewComments] = useState({});

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    try {
      const res = await apiClient.get("/projects");
      setProjects(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newProject.title || !newProject.description) {
      toast.error("Title and description required");
      return;
    }
    setCreating(true);
    try {
      const data = { ...newProject, tags: newProject.tags.split(",").map(t => t.trim()).filter(t => t) };
      const res = await apiClient.post("/projects", data);
      setProjects([res.data, ...projects]);
      setNewProject({ title: "", description: "", image_url: "", demo_url: "", github_url: "", tags: "" });
      setCreateOpen(false);
      toast.success("Project created!");
    } catch (error) {
      toast.error("Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const likeProject = async (projectId) => {
    try {
      const res = await apiClient.post(`/projects/${projectId}/like`);
      setProjects(projects.map(p => p.id === projectId ? { ...p, likes: res.data.likes } : p));
    } catch (error) {
      toast.error("Failed");
    }
  };

  const deleteProject = async (projectId) => {
    try {
      await apiClient.delete(`/projects/${projectId}`);
      setProjects(projects.filter(p => p.id !== projectId));
      toast.success("Deleted");
    } catch (error) {
      toast.error("Failed");
    }
  };

  const toggleComments = async (projectId) => {
    if (expandedComments[projectId]) {
      setExpandedComments({ ...expandedComments, [projectId]: false });
      return;
    }
    setExpandedComments({ ...expandedComments, [projectId]: true });
    if (!comments[projectId]) {
      try {
        const res = await apiClient.get(`/projects/${projectId}/comments`);
        setComments({ ...comments, [projectId]: res.data });
      } catch (error) { console.error(error); }
    }
  };

  const addComment = async (projectId) => {
    const content = newComments[projectId]?.trim();
    if (!content) return;
    try {
      const res = await apiClient.post(`/projects/${projectId}/comments`, { content });
      setComments({ ...comments, [projectId]: [...(comments[projectId] || []), res.data] });
      setNewComments({ ...newComments, [projectId]: "" });
      setProjects(projects.map(p => p.id === projectId ? { ...p, comment_count: (p.comment_count || 0) + 1 } : p));
    } catch (error) {
      toast.error("Failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <Navigation />
      <div className="pt-20 pb-12 px-4 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FolderKanban className="w-8 h-8 text-violet-400" /> Projects
            </h1>
            <p className="text-white/50 mt-1">Share your work with the community</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-xl">
                <Plus className="w-4 h-4 mr-2" /> New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#12121a] border-white/10 max-w-lg">
              <DialogHeader><DialogTitle className="text-white">Create Project</DialogTitle></DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 mt-4">
                <div>
                  <Label className="text-white/70">Title *</Label>
                  <Input value={newProject.title} onChange={(e) => setNewProject({ ...newProject, title: e.target.value })} className="bg-white/5 border-white/10 mt-1" placeholder="My Awesome Project" />
                </div>
                <div>
                  <Label className="text-white/70">Description *</Label>
                  <Textarea value={newProject.description} onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} className="bg-white/5 border-white/10 mt-1 min-h-[100px]" placeholder="Describe your project..." />
                </div>
                <div>
                  <Label className="text-white/70">Image URL</Label>
                  <Input value={newProject.image_url} onChange={(e) => setNewProject({ ...newProject, image_url: e.target.value })} className="bg-white/5 border-white/10 mt-1" placeholder="https://..." />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white/70">Demo URL</Label>
                    <Input value={newProject.demo_url} onChange={(e) => setNewProject({ ...newProject, demo_url: e.target.value })} className="bg-white/5 border-white/10 mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/70">GitHub URL</Label>
                    <Input value={newProject.github_url} onChange={(e) => setNewProject({ ...newProject, github_url: e.target.value })} className="bg-white/5 border-white/10 mt-1" />
                  </div>
                </div>
                <div>
                  <Label className="text-white/70">Tags (comma separated)</Label>
                  <Input value={newProject.tags} onChange={(e) => setNewProject({ ...newProject, tags: e.target.value })} className="bg-white/5 border-white/10 mt-1" placeholder="react, nodejs, ai" />
                </div>
                <Button type="submit" disabled={creating} className="w-full bg-violet-600 hover:bg-violet-700">
                  {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />} Create
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-violet-400" /></div>
        ) : projects.length === 0 ? (
          <Card className="bg-[#12121a] border-white/10 rounded-2xl">
            <CardContent className="p-12 text-center">
              <FolderKanban className="w-16 h-16 text-white/20 mx-auto mb-4" />
              <p className="text-white/50">No projects yet. Be the first!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.map((project) => (
              <Card key={project.id} className="bg-[#12121a] border-white/10 rounded-2xl overflow-hidden group">
                {project.image_url && (
                  <div className="h-48 overflow-hidden">
                    <img src={project.image_url} alt={project.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </div>
                )}
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <Link to={`/profile/${project.user_id}`} className="flex items-center gap-2">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={project.user_avatar} />
                        <AvatarFallback className="bg-violet-500/20 text-violet-400 text-xs">{project.user_name?.[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-white text-sm font-medium">{project.user_name}</p>
                        <p className="text-white/40 text-xs">{new Date(project.created_at).toLocaleDateString()}</p>
                      </div>
                    </Link>
                    {(project.user_id === user?.id || user?.role === "admin") && (
                      <Button variant="ghost" size="icon" onClick={() => deleteProject(project.id)} className="text-white/40 hover:text-red-400"><Trash2 className="w-4 h-4" /></Button>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{project.title}</h3>
                  <p className="text-white/60 text-sm mb-4 line-clamp-3">{project.description}</p>
                  {project.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {project.tags.map((tag, idx) => (<Badge key={idx} className="bg-violet-500/10 text-violet-400 border-violet-500/30">{tag}</Badge>))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-4">
                    {project.demo_url && (<a href={project.demo_url} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline" className="border-white/10 text-white/70"><ExternalLink className="w-3 h-3 mr-1" /> Demo</Button></a>)}
                    {project.github_url && (<a href={project.github_url} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline" className="border-white/10 text-white/70"><Github className="w-3 h-3 mr-1" /> Code</Button></a>)}
                  </div>
                  <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                    <Button variant="ghost" size="sm" onClick={() => likeProject(project.id)} className={`gap-2 ${project.likes?.includes(user?.id) ? "text-red-400" : "text-white/50"}`}>
                      <Heart className={`w-4 h-4 ${project.likes?.includes(user?.id) ? "fill-red-400" : ""}`} /> {project.likes?.length || 0}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggleComments(project.id)} className="gap-2 text-white/50">
                      <MessageCircle className="w-4 h-4" /> {project.comment_count || 0}
                    </Button>
                  </div>
                  {expandedComments[project.id] && (
                    <div className="mt-4 pt-4 border-t border-white/5">
                      {comments[project.id]?.map((c) => (
                        <div key={c.id} className="flex gap-2 mb-3">
                          <Avatar className="w-6 h-6"><AvatarFallback className="bg-white/10 text-xs">{c.user_name?.[0]}</AvatarFallback></Avatar>
                          <div className="flex-1 bg-white/5 rounded-xl px-3 py-2">
                            <p className="text-white text-xs font-medium">{c.user_name}</p>
                            <p className="text-white/70 text-sm">{c.content}</p>
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-2 mt-3">
                        <Input value={newComments[project.id] || ""} onChange={(e) => setNewComments({ ...newComments, [project.id]: e.target.value })} placeholder="Comment..." className="flex-1 bg-white/5 border-white/10 rounded-full text-sm" onKeyDown={(e) => e.key === "Enter" && addComment(project.id)} />
                        <Button size="icon" onClick={() => addComment(project.id)} className="rounded-full bg-violet-600"><Send className="w-4 h-4" /></Button>
                      </div>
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

export default ProjectsPage;
