import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { FolderOpen, Plus, ExternalLink, Github, Loader2, Trash2, X, LogIn } from "lucide-react";

const ProjectsPage = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [myProjects, setMyProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({ title: "", description: "", link: "", github_url: "", tags: "" });

  useEffect(() => {
    fetchProjects();
  }, [user]);

  const fetchProjects = async () => {
    try {
      const res = await apiClient.get("/projects");
      setProjects(res.data);
      if (user) {
        const myRes = await apiClient.get("/projects/me");
        setMyProjects(myRes.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      toast.error("Please fill in required fields");
      return;
    }

    setSubmitting(true);
    try {
      const tags = formData.tags.split(",").map(t => t.trim()).filter(t => t);
      await apiClient.post("/projects", { ...formData, tags });
      toast.success("Project added!");
      setFormData({ title: "", description: "", link: "", github_url: "", tags: "" });
      setShowForm(false);
      fetchProjects();
    } catch (error) {
      toast.error("Failed to add project");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm("Delete this project?")) return;
    try {
      await apiClient.delete(`/projects/${projectId}`);
      toast.success("Project deleted");
      fetchProjects();
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      <section className="relative pt-32 pb-12 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <Badge className="mb-4 bg-indigo-500/10 text-indigo-400 border-indigo-500/30">Community Projects</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">Projects Showcase</h1>
          <p className="text-zinc-400 max-w-xl mx-auto mb-8">
            Check out what the community is building. Sign in to share your own projects!
          </p>
          
          {user ? (
            <Button onClick={() => setShowForm(!showForm)} className="rounded-full bg-indigo-500 hover:bg-indigo-600">
              <Plus className="w-4 h-4 mr-2" /> Add Your Project
            </Button>
          ) : (
            <Link to="/auth">
              <Button className="rounded-full bg-indigo-500 hover:bg-indigo-600">
                <LogIn className="w-4 h-4 mr-2" /> Sign In to Add Project
              </Button>
            </Link>
          )}
        </div>
      </section>

      {showForm && user && (
        <section className="py-6 px-6">
          <div className="max-w-2xl mx-auto">
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Add New Project</h3>
                  <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="w-4 h-4" /></Button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Project Title *</Label>
                    <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="My Awesome Project" className="bg-zinc-900/50 border-zinc-800" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Description *</Label>
                    <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="What does your project do?" className="bg-zinc-900/50 border-zinc-800 min-h-[100px]" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-zinc-300">Live Link</Label>
                      <Input value={formData.link} onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                        placeholder="https://myproject.com" className="bg-zinc-900/50 border-zinc-800" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-zinc-300">GitHub URL</Label>
                      <Input value={formData.github_url} onChange={(e) => setFormData({ ...formData, github_url: e.target.value })}
                        placeholder="https://github.com/..." className="bg-zinc-900/50 border-zinc-800" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Tags (comma separated)</Label>
                    <Input value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                      placeholder="react, node, ai" className="bg-zinc-900/50 border-zinc-800" />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full rounded-xl bg-indigo-500 hover:bg-indigo-600 py-5">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                    Add Project
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <section className="py-12 px-6">
        <div className="max-w-5xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-400" /></div>
          ) : projects.length === 0 ? (
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardContent className="p-12 text-center">
                <FolderOpen className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Projects Yet</h3>
                <p className="text-zinc-400">Be the first to share your project!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.map((project) => (
                <Card key={project.id} className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-semibold text-white">{project.title}</h3>
                        <p className="text-xs text-zinc-500">by {project.user_name}</p>
                      </div>
                      {user && myProjects.some(p => p.id === project.id) && (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(project.id)} className="text-zinc-500 hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <p className="text-zinc-400 text-sm mb-4 line-clamp-3">{project.description}</p>
                    {project.tags && project.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {project.tags.map((tag, i) => (
                          <span key={i} className="px-2 py-1 bg-zinc-800/50 rounded text-xs text-zinc-400">{tag}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {project.link && (
                        <a href={project.link} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm" className="border-zinc-700 text-zinc-300">
                            <ExternalLink className="w-4 h-4 mr-1" /> Live
                          </Button>
                        </a>
                      )}
                      {project.github_url && (
                        <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm" className="border-zinc-700 text-zinc-300">
                            <Github className="w-4 h-4 mr-1" /> GitHub
                          </Button>
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ProjectsPage;
