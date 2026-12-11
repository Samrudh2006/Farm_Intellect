import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Users,
  MessageSquare,
  ThumbsUp,
  Share2,
  Award,
  Zap,
  CheckCircle,
  Plus,
  Calendar,
  ClipboardList
} from "lucide-react";
import { toast } from "sonner";
import {
  appendForumComment,
  getExpertBookings,
  getForumComments,
  getForumPosts,
  getLikedForumPostIds,
  saveForumPosts,
  toggleForumPostLike,
  type StoredForumComment,
  type StoredForumPost,
  type ExpertBooking
} from "@/lib/phase1-storage";

type PostCategory = "success" | "question" | "tip" | "problem";

const CATEGORIES: { value: PostCategory; label: string; icon: typeof Award }[] = [
  { value: "success", label: "Success Story", icon: Award },
  { value: "question", label: "Question", icon: MessageSquare },
  { value: "tip", label: "Tip", icon: Zap },
  { value: "problem", label: "Alert", icon: CheckCircle }
];

const categoryOf = (value: string): PostCategory => {
  const found = CATEGORIES.find((category) => category.value === value);
  return found ? found.value : "question";
};

const categoryLabel = (value: string) =>
  CATEGORIES.find((category) => category.value === value)?.label ?? "Post";

const whenText = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "date not recorded";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? `today at ${date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const titleFromContent = (content: string) => {
  const firstLine = content.trim().split("\n")[0];
  return firstLine.length > 80 ? `${firstLine.slice(0, 77)}...` : firstLine;
};

export const FarmerCollaborationHub = () => {
  const [posts, setPosts] = useState<StoredForumPost[]>(() => getForumPosts());
  const [likedIds, setLikedIds] = useState<string[]>(() => getLikedForumPostIds());
  const [selectedCategory, setSelectedCategory] = useState<"all" | PostCategory>("all");
  const [newPost, setNewPost] = useState("");
  const [newPostCategory, setNewPostCategory] = useState<PostCategory>("question");
  const [openPostId, setOpenPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<StoredForumComment[]>(() => getForumComments());
  const [newComment, setNewComment] = useState("");
  const [bookings] = useState<ExpertBooking[]>(() => getExpertBookings());

  const refresh = useCallback(() => {
    setPosts(getForumPosts());
    setLikedIds(getLikedForumPostIds());
    setComments(getForumComments());
  }, []);

  useEffect(() => {
    window.addEventListener("phase1-storage-updated", refresh);
    return () => window.removeEventListener("phase1-storage-updated", refresh);
  }, [refresh]);

  const filteredPosts = useMemo(
    () =>
      selectedCategory === "all"
        ? posts
        : posts.filter((post) => categoryOf(post.category) === selectedCategory),
    [posts, selectedCategory]
  );

  const commentCount = (postId: string) => comments.filter((comment) => comment.postId === postId).length;

  const handleLike = (postId: string) => {
    setPosts(toggleForumPostLike(postId));
    setLikedIds(getLikedForumPostIds());
  };

  const handleCopy = async (post: StoredForumPost) => {
    const text = `${titleFromContent(post.content)}\n\n${post.content}`;
    try {
      await navigator.clipboard.writeText(text);
      toast("Post text copied to the clipboard");
    } catch {
      toast.error("Could not copy the post text on this device");
    }
  };

  const submitPost = () => {
    const content = newPost.trim();
    if (!content) return;
    const post: StoredForumPost = {
      id: `post-${Date.now()}`,
      title: titleFromContent(content),
      content,
      category: newPostCategory,
      tags: [],
      createdAt: new Date().toISOString(),
      likes: 0,
      views: 0
    };
    const next = [post, ...posts];
    saveForumPosts(next);
    setPosts(next);
    setNewPost("");
    setSelectedCategory("all");
    toast("Post saved on this device");
  };

  const submitComment = (postId: string) => {
    const content = newComment.trim();
    if (!content) return;
    appendForumComment({
      id: `comment-${Date.now()}`,
      postId,
      content,
      createdAt: new Date().toISOString()
    });
    setComments(getForumComments());
    setNewComment("");
  };

  const myPosts = posts.length;
  const likesReceived = posts.reduce((total, post) => total + post.likes, 0);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-chakra" />
          Farmer Collaboration Hub
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Share what happened in your field and read what you have shared. Posts are stored on this
          device until an account is connected.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="feed" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="share">Share</TabsTrigger>
            <TabsTrigger value="experts">Consultations</TabsTrigger>
            <TabsTrigger value="leaderboard">Contributions</TabsTrigger>
          </TabsList>

          <TabsContent value="feed" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
              >
                All posts ({posts.length})
              </Button>
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                return (
                  <Button
                    key={category.value}
                    variant={selectedCategory === category.value ? "default" : "outline"}
                    size="sm"
                    className="flex items-center gap-1"
                    onClick={() => setSelectedCategory(category.value)}
                  >
                    <Icon className="h-3 w-3" />
                    {category.label}
                  </Button>
                );
              })}
            </div>

            {filteredPosts.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                {posts.length === 0
                  ? "No posts yet. Nothing is shown here until you write one."
                  : "No posts in this category yet."}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPosts.map((post) => (
                  <Card key={post.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold">You</h4>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>{whenText(post.createdAt)}</span>
                          </div>
                        </div>
                        <Badge variant="outline">{categoryLabel(post.category)}</Badge>
                      </div>

                      <p className="mb-3 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>

                      <div className="flex items-center justify-between pt-3 border-t">
                        <div className="flex items-center gap-4">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleLike(post.id)}
                            aria-label="Like post"
                            aria-pressed={likedIds.includes(post.id)}
                            className="flex items-center gap-1"
                          >
                            <ThumbsUp
                              className={`h-4 w-4 ${likedIds.includes(post.id) ? "text-chakra" : ""}`}
                            />
                            <span>{post.likes}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Show comments"
                            onClick={() => {
                              setOpenPostId(openPostId === post.id ? null : post.id);
                              setNewComment("");
                            }}
                            className="flex items-center gap-1"
                          >
                            <MessageSquare className="h-4 w-4" />
                            <span>{commentCount(post.id)}</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(post)}
                            className="flex items-center gap-1"
                          >
                            <Share2 className="h-4 w-4" />
                            <span>Copy text</span>
                          </Button>
                        </div>
                      </div>

                      {openPostId === post.id && (
                        <div className="mt-3 space-y-3 border-t pt-3">
                          {commentCount(post.id) === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              No comments on this post yet.
                            </p>
                          ) : (
                            comments
                              .filter((comment) => comment.postId === post.id)
                              .map((comment) => (
                                <div key={comment.id} className="rounded-md bg-muted/50 p-3">
                                  <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    You, {whenText(comment.createdAt)}
                                  </p>
                                </div>
                              ))
                          )}
                          <Textarea
                            aria-label="Write a comment"
                            placeholder="Add a note to this post"
                            value={newComment}
                            onChange={(event) => setNewComment(event.target.value)}
                            rows={2}
                          />
                          <Button
                            size="sm"
                            onClick={() => submitComment(post.id)}
                            disabled={!newComment.trim()}
                          >
                            Add comment
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="share" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Share Your Experience</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Write what happened in your field, a question you want to keep track of, or a tip
                  worth remembering.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  aria-label="Post content"
                  placeholder="What's on your mind? Share your farming experience, ask a question, or give tips to other farmers..."
                  value={newPost}
                  onChange={(event) => setNewPost(event.target.value)}
                  rows={4}
                />

                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    return (
                      <Button
                        key={category.value}
                        variant={newPostCategory === category.value ? "default" : "outline"}
                        size="sm"
                        className="flex items-center gap-1"
                        onClick={() => setNewPostCategory(category.value)}
                      >
                        <Icon className="h-3 w-3" />
                        {category.label}
                      </Button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Saved on this device. Nothing is sent to another farmer.
                  </p>
                  <Button onClick={submitPost} disabled={!newPost.trim()}>
                    <Plus className="h-4 w-4 mr-1" />
                    Save post
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Post Templates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { icon: Award, title: "Success Story", template: "🌾 Great results with my [crop] this season! [Describe your success and methods used]" },
                    { icon: MessageSquare, title: "Ask Question", template: "🤔 Need help with [specific problem]. Has anyone experienced [describe issue]?" },
                    { icon: Zap, title: "Share Tip", template: "💡 Pro tip: [Your farming tip or technique that worked well]" },
                    { icon: CheckCircle, title: "Alert/Warning", template: "🚨 Alert: [Describe problem/pest/disease] in [location]. [Prevention/solution advice]" }
                  ].map((template) => (
                    <Button
                      key={template.title}
                      variant="outline"
                      className="h-auto p-3 text-left justify-start"
                      onClick={() => setNewPost(template.template)}
                    >
                      <template.icon className="h-5 w-5 mr-2 flex-shrink-0" />
                      <div>
                        <p className="font-medium">{template.title}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {template.template.substring(0, 50)}...
                        </p>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="experts" className="space-y-4">
            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No expert profiles are listed here. This page does not show any expert, rating or
              consultation count until real ones are connected.
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ClipboardList className="h-4 w-4" />
                  Your consultation requests
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No consultations requested yet. Requests you send from the expert consultation
                    page appear here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {bookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="flex items-start justify-between rounded-lg border p-3"
                      >
                        <div>
                          <p className="font-medium">
                            {booking.expertName || "Expert not named yet"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {booking.expertise || "Topic not recorded"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {booking.slot ? `Requested for ${booking.slot}` : "No time requested"}
                          </p>
                        </div>
                        <Badge variant="outline">{booking.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your contributions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg border p-3">
                    <p className="text-2xl font-bold text-foreground">{myPosts}</p>
                    <p className="text-xs text-muted-foreground">posts saved on this device</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-2xl font-bold text-foreground">{likesReceived}</p>
                    <p className="text-xs text-muted-foreground">likes on your posts</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  There is no community leaderboard yet: posts live on this device, so no other
                  farmer's points could be counted honestly.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
