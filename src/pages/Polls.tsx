import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { getPolls, savePolls, type StoredPoll } from "@/lib/phase1-storage";
import { CheckCircle, Clock, MessageCircle, Plus, TrendingUp, Vote, Wheat } from "lucide-react";

const CATEGORIES = [
  { value: "crop_selection" as const, label: "Crop selection", icon: Wheat },
  { value: "pricing" as const, label: "Pricing", icon: TrendingUp },
  { value: "technique" as const, label: "Technique", icon: CheckCircle },
  { value: "market_trend" as const, label: "Market trend", icon: MessageCircle },
];

const emptyDraft = {
  title: "",
  description: "",
  category: "crop_selection" as StoredPoll["category"],
  options: ["", ""],
  endDate: "",
};

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function isClosed(poll: StoredPoll, today = todayIso()) {
  return Boolean(poll.endDate && poll.endDate < today);
}

const Polls = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useCurrentUser();
  const [polls, setPolls] = useState<StoredPoll[]>(() => getPolls());
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [formError, setFormError] = useState<string | null>(null);

  const active = useMemo(() => polls.filter((poll) => !isClosed(poll)), [polls]);
  const closed = useMemo(() => polls.filter((poll) => isClosed(poll)), [polls]);

  const handleCreatePoll = () => {
    const options = draft.options.map((option) => option.trim()).filter(Boolean);
    if (!draft.title.trim()) {
      setFormError("Give the poll a question first.");
      return;
    }
    if (options.length < 2) {
      setFormError("A poll needs at least two options.");
      return;
    }
    const poll: StoredPoll = {
      id: `poll-${Date.now()}`,
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      options: options.map((text, index) => ({ id: `opt-${Date.now()}-${index}`, text })),
      endDate: draft.endDate || null,
      createdAt: new Date().toISOString(),
      voteOptionId: null,
    };
    const next = [poll, ...polls];
    setPolls(next);
    savePolls(next);
    setDraft(emptyDraft);
    setFormError(null);
    setShowCreatePoll(false);
  };

  const handleVote = (pollId: string, optionId: string) => {
    const next = polls.map((poll) =>
      poll.id === pollId ? { ...poll, voteOptionId: optionId } : poll,
    );
    setPolls(next);
    savePolls(next);
  };

  const renderPoll = (poll: StoredPoll) => {
    const category = CATEGORIES.find((item) => item.value === poll.category) ?? CATEGORIES[0];
    const CategoryIcon = category.icon;
    const closedPoll = isClosed(poll);

    return (
      <Card key={poll.id} className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  <CategoryIcon className="h-3 w-3 mr-1" />
                  {category.label}
                </Badge>
                {closedPoll && <Badge variant="secondary">Closed</Badge>}
              </div>
              <CardTitle className="text-xl">{poll.title}</CardTitle>
              {poll.description && <CardDescription>{poll.description}</CardDescription>}
            </div>
            {poll.endDate && (
              <div className="flex items-center gap-1 text-right text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {closedPoll ? "Closed" : "Closes"} {poll.endDate}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {poll.options.map((option) => {
            const chosen = poll.voteOptionId === option.id;
            return (
              <div key={option.id} className="flex items-center justify-between rounded-md border p-3">
                <div className="flex items-center gap-2">
                  {chosen ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleVote(poll.id, option.id)}
                      disabled={closedPoll || Boolean(poll.voteOptionId)}
                      aria-label={`Vote for ${option.text}`}
                    >
                      <Vote className="h-4 w-4" />
                    </Button>
                  )}
                  <span className={chosen ? "font-medium text-green-600" : ""}>{option.text}</span>
                </div>
                {chosen && <span className="text-sm text-muted-foreground">Your vote</span>}
              </div>
            );
          })}
          {poll.voteOptionId && (
            <p className="text-xs text-muted-foreground">
              This answer is saved on this device. Polls are not shared with other farmers yet, so there are no
              community totals here.
            </p>
          )}
        </CardContent>
      </Card>
    );
  };

  const emptyState = (title: string, body: string) => (
    <Card className="text-center py-12">
      <CardContent>
        <Vote className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium mb-2">{title}</h3>
        <p className="text-muted-foreground mb-4">{body}</p>
        <Button onClick={() => setShowCreatePoll(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create a poll
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header user={{ name: user.name, role: "farmer" }} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole="farmer" />

      <main id="main-content" tabIndex={-1} className="md:ml-64 p-6">
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold">Community Polls</h1>
              <p className="text-muted-foreground">
                Ask a question and record your own answer. Polls stay in this browser; nothing is sent to other
                farmers yet.
              </p>
            </div>
            <Button onClick={() => setShowCreatePoll(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Poll
            </Button>
          </div>

          {showCreatePoll && (
            <Card>
              <CardHeader>
                <CardTitle>New poll</CardTitle>
                <CardDescription>One question and at least two options.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="poll-title">Question</Label>
                  <Input
                    id="poll-title"
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    placeholder="Which crop should we sow this Rabi season?"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="poll-description">Details</Label>
                  <Textarea
                    id="poll-description"
                    value={draft.description}
                    onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    placeholder="Optional context for the question"
                  />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="poll-category">Category</Label>
                    <select
                      id="poll-category"
                      className="w-full rounded-md border border-input bg-background p-2 text-sm"
                      value={draft.category}
                      onChange={(event) =>
                        setDraft({ ...draft, category: event.target.value as StoredPoll["category"] })
                      }
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="poll-end">Closes on</Label>
                    <Input
                      id="poll-end"
                      type="date"
                      value={draft.endDate}
                      onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Options</Label>
                  {draft.options.map((option, index) => (
                    <Input
                      key={index}
                      value={option}
                      aria-label={`Option ${index + 1}`}
                      onChange={(event) => {
                        const options = [...draft.options];
                        options[index] = event.target.value;
                        setDraft({ ...draft, options });
                      }}
                      placeholder={`Option ${index + 1}`}
                    />
                  ))}
                  {draft.options.length < 6 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDraft({ ...draft, options: [...draft.options, ""] })}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add option
                    </Button>
                  )}
                </div>

                {formError && (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                )}

                <div className="flex gap-2">
                  <Button onClick={handleCreatePoll}>Save poll</Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreatePoll(false);
                      setFormError(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="active" className="space-y-6">
            <TabsList>
              <TabsTrigger value="active">Active Polls</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
              <TabsTrigger value="my-polls">My Polls</TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-6">
              <div className="grid gap-6">
                {active.length === 0
                  ? emptyState("No active polls", "You have not created a poll that is still open.")
                  : active.map(renderPoll)}
              </div>
            </TabsContent>

            <TabsContent value="completed" className="space-y-6">
              <div className="grid gap-6">
                {closed.length === 0
                  ? emptyState("No closed polls", "Polls move here once their closing date has passed.")
                  : closed.map(renderPoll)}
              </div>
            </TabsContent>

            <TabsContent value="my-polls" className="space-y-6">
              <div className="grid gap-6">
                {polls.length === 0
                  ? emptyState("No polls created yet", "Create a poll to record your own answer to a question.")
                  : polls.map(renderPoll)}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Polls;
