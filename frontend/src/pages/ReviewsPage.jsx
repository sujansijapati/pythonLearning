import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useAuth, apiClient } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { 
  Star, 
  Send,
  Loader2,
  LogIn,
  Edit,
  Trash2,
  Quote,
  Users,
  TrendingUp
} from "lucide-react";

const ReviewsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, average: 0, distribution: {} });
  const [myReview, setMyReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    rating: 5,
    title: "",
    content: ""
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [reviewsRes, statsRes] = await Promise.all([
        apiClient.get("/reviews"),
        apiClient.get("/reviews/stats")
      ]);
      setReviews(reviewsRes.data);
      setStats(statsRes.data);

      if (user) {
        try {
          const myReviewRes = await apiClient.get("/reviews/me");
          if (myReviewRes.data) {
            setMyReview(myReviewRes.data);
            setFormData({
              rating: myReviewRes.data.rating,
              title: myReviewRes.data.title,
              content: myReviewRes.data.content
            });
          }
        } catch (error) {
          // User hasn't submitted a review yet
        }
      }
    } catch (error) {
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.content) {
      toast.error("Please fill in all fields");
      return;
    }

    setSubmitting(true);
    try {
      if (myReview) {
        await apiClient.put("/reviews", formData);
        toast.success("Review updated successfully!");
      } else {
        await apiClient.post("/reviews", formData);
        toast.success("Review submitted successfully!");
      }
      setEditMode(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete your review?")) return;
    
    try {
      await apiClient.delete("/reviews");
      setMyReview(null);
      setFormData({ rating: 5, title: "", content: "" });
      toast.success("Review deleted successfully");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete review");
    }
  };

  const StarRating = ({ rating, setRating, readonly = false }) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => !readonly && setRating(star)}
            className={`${readonly ? "cursor-default" : "cursor-pointer hover:scale-110"} transition-transform`}
          >
            <Star
              className={`w-6 h-6 ${
                star <= rating
                  ? "text-amber-400 fill-amber-400"
                  : "text-zinc-600"
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-32 pb-12 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-amber-500/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-72 h-72 bg-purple-500/20 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <Badge className="mb-4 bg-amber-500/10 text-amber-400 border-amber-500/30">
            Testimonials
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            What People
            <span className="block gradient-text">Say About Me</span>
          </h1>
          <p className="text-zinc-400 max-w-xl mx-auto">
            Read reviews from people who have worked with me or share your own experience.
          </p>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-8 px-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Average Rating */}
                <div className="text-center">
                  <div className="text-5xl font-bold text-white mb-2">
                    {stats.average || "0.0"}
                  </div>
                  <StarRating rating={Math.round(stats.average)} readonly />
                  <p className="text-zinc-500 text-sm mt-2">Average Rating</p>
                </div>

                {/* Total Reviews */}
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Users className="w-8 h-8 text-indigo-400" />
                    <span className="text-5xl font-bold text-white">{stats.total}</span>
                  </div>
                  <p className="text-zinc-500 text-sm">Total Reviews</p>
                </div>

                {/* Distribution */}
                <div className="space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = stats.distribution[star] || 0;
                    const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2">
                        <span className="text-xs text-zinc-500 w-3">{star}</span>
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        <Progress value={percentage} className="flex-1 h-2 bg-zinc-800" />
                        <span className="text-xs text-zinc-500 w-6">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Write Review Section */}
      <section className="py-8 px-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-3">
                <Edit className="w-5 h-5 text-indigo-400" />
                {myReview ? "Your Review" : "Write a Review"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!user ? (
                <div className="text-center py-8">
                  <p className="text-zinc-400 mb-4">Please sign in to leave a review</p>
                  <Link to="/auth">
                    <Button className="rounded-full bg-indigo-500 hover:bg-indigo-600 text-white gap-2">
                      <LogIn className="w-4 h-4" />
                      Sign In to Review
                    </Button>
                  </Link>
                </div>
              ) : myReview && !editMode ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <StarRating rating={myReview.rating} readonly />
                      <h4 className="text-lg font-semibold text-white mt-2">{myReview.title}</h4>
                      <p className="text-zinc-400 mt-2">{myReview.content}</p>
                      <p className="text-zinc-600 text-sm mt-3">Posted on {formatDate(myReview.created_at)}</p>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-4 border-t border-zinc-800">
                    <Button
                      data-testid="edit-review-btn"
                      variant="outline"
                      onClick={() => setEditMode(true)}
                      className="border-zinc-700 text-zinc-300"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Review
                    </Button>
                    <Button
                      data-testid="delete-review-btn"
                      variant="outline"
                      onClick={handleDelete}
                      className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-zinc-300">Your Rating</Label>
                    <StarRating
                      rating={formData.rating}
                      setRating={(rating) => setFormData({ ...formData, rating })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-zinc-300">Review Title</Label>
                    <Input
                      id="title"
                      data-testid="review-title-input"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Summarize your experience"
                      className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="content" className="text-zinc-300">Your Review</Label>
                    <Textarea
                      id="content"
                      data-testid="review-content-input"
                      value={formData.content}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      placeholder="Share your experience..."
                      className="bg-zinc-900/50 border-zinc-800 focus:border-indigo-500 min-h-[120px] resize-none"
                    />
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      data-testid="submit-review-btn"
                      disabled={submitting}
                      className="flex-1 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white py-5"
                    >
                      {submitting ? (
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      ) : (
                        <Send className="w-5 h-5 mr-2" />
                      )}
                      {myReview ? "Update Review" : "Submit Review"}
                    </Button>
                    {editMode && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditMode(false)}
                        className="border-zinc-700 text-zinc-300"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Reviews List */}
      <section className="py-12 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <Quote className="w-6 h-6 text-amber-400" />
            All Reviews
          </h2>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            </div>
          ) : reviews.length === 0 ? (
            <Card className="bg-zinc-900/50 border-zinc-800 rounded-2xl">
              <CardContent className="p-12 text-center">
                <Star className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Reviews Yet</h3>
                <p className="text-zinc-400">Be the first to leave a review!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <Card
                  key={review.id}
                  data-testid={`review-${review.id}`}
                  className="bg-zinc-900/50 border-zinc-800 rounded-2xl card-hover"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="w-12 h-12 border border-zinc-700">
                        <AvatarImage src={review.user_avatar} />
                        <AvatarFallback className="bg-indigo-500/20 text-indigo-400">
                          {review.user_name?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-white">{review.user_name}</h4>
                            <p className="text-xs text-zinc-500">{formatDate(review.created_at)}</p>
                          </div>
                          <StarRating rating={review.rating} readonly />
                        </div>
                        <h5 className="text-lg font-medium text-white mb-2">{review.title}</h5>
                        <p className="text-zinc-400">{review.content}</p>
                      </div>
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

export default ReviewsPage;
