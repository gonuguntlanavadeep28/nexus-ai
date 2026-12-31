"use client";

import * as React from "react";
import { Loader2, MessagesSquare, Plus, SendHorizonal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MarkdownLite } from "./markdown-lite";
import { aiFetch, AiClientError, DEMO_BADGE_TEXT, type AiUsage } from "./ai-client";

type ChatMode = "mentor" | "study" | "programming" | "aiml";

const MODES: { value: ChatMode; label: string; hint: string }[] = [
  { value: "mentor", label: "Mentor", hint: "Career direction & next steps" },
  { value: "study", label: "Study", hint: "Revision plans & exam prep" },
  { value: "programming", label: "Programming", hint: "Concepts, debugging, DSA" },
  { value: "aiml", label: "AI / ML", hint: "Roadmap, maths, projects" },
];

const STARTERS: Record<ChatMode, string[]> = {
  mentor: ["What should I focus on this month?", "How do I prepare for placements?"],
  study: ["Make me a 7-day revision plan", "How do I stop forgetting what I study?"],
  programming: ["How should I learn data structures?", "Give me a practice problem at my level"],
  aiml: ["What should I learn first for ML?", "Suggest a beginner ML project"],
};

interface ConversationSummary {
  id: string;
  title: string;
  mode: ChatMode;
  updatedAt: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatResponse {
  conversationId: string | null;
  mode: ChatMode;
  message: { role: "assistant"; content: string };
  demo: boolean;
  followUps: string[];
  usage: AiUsage;
  warning?: string;
}

export function MentorChat({ userName }: { userName: string | null }) {
  const [mode, setMode] = React.useState<ChatMode>("mentor");
  const [conversations, setConversations] = React.useState<ConversationSummary[]>([]);
  const [conversationId, setConversationId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [followUps, setFollowUps] = React.useState<string[]>(STARTERS.mentor);
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [loadingHistory, setLoadingHistory] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [usage, setUsage] = React.useState<AiUsage | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const refreshConversations = React.useCallback(async () => {
    try {
      const data = await aiFetch<{ conversations: ConversationSummary[] }>(
        "/api/v1/ai/conversations",
      );
      setConversations(data.conversations);
    } catch {
      // History is best-effort; chat itself still works.
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [usageData] = await Promise.all([
          aiFetch<AiUsage>("/api/v1/ai/usage"),
          refreshConversations(),
        ]);
        if (!cancelled) setUsage(usageData);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof AiClientError ? err.message : "Could not load AI status.");
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshConversations]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  const startNewChat = (nextMode: ChatMode = mode) => {
    setMode(nextMode);
    setConversationId(null);
    setMessages([]);
    setFollowUps(STARTERS[nextMode]);
    setError(null);
    textareaRef.current?.focus();
  };

  const openConversation = async (summary: ConversationSummary) => {
    setError(null);
    try {
      const data = await aiFetch<{
        conversation: ConversationSummary;
        messages: { role: string; content: string }[];
      }>(`/api/v1/ai/conversations/${summary.id}`);
      setConversationId(data.conversation.id);
      setMode(data.conversation.mode);
      setMessages(
        data.messages
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      );
      setFollowUps(STARTERS[data.conversation.mode]);
    } catch (err) {
      setError(err instanceof AiClientError ? err.message : "Could not open that conversation.");
    }
  };

  const send = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    setError(null);
    setSending(true);
    setDraft("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    try {
      const data = await aiFetch<ChatResponse>("/api/v1/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          mode,
          message: text,
          ...(conversationId ? { conversationId } : {}),
        }),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: data.message.content }]);
      if (data.conversationId) setConversationId(data.conversationId);
      setFollowUps(data.followUps?.length ? data.followUps : STARTERS[mode]);
      setUsage(data.usage);
      if (data.warning) setError(data.warning);
      void refreshConversations();
    } catch (err) {
      setError(
        err instanceof AiClientError
          ? err.message
          : "Something went wrong. Your message is still in the box below — try again.",
      );
      setDraft(text);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div className="mx-auto max-w-6xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        AI mentor
      </p>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[clamp(36px,5vw,60px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Ask your <span className="serif-accent text-[1.05em]">mentor</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <div className="flex flex-wrap items-center gap-2.5">
          {usage?.mode === "demo" ? (
            <Badge variant="sample">{DEMO_BADGE_TEXT}</Badge>
          ) : usage ? (
            <Badge variant="lime">
              Live · {usage.provider} / {usage.model}
            </Badge>
          ) : null}
          {usage ? (
            <Badge variant="outline">
              {usage.used}/{usage.limit} today · resets midnight IST
            </Badge>
          ) : null}
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
        {firstName ? `${firstName}, answers` : "Answers"} use your profile — branch, skills,
        goal and weekly hours. Guidance separates facts from suggestions and never invents
        college or placement figures.
      </p>

      {/* Mode tabs */}
      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Mentor mode">
        {MODES.map((entry) => (
          <button
            key={entry.value}
            type="button"
            role="tab"
            aria-selected={mode === entry.value}
            title={entry.hint}
            onClick={() => startNewChat(entry.value)}
            className={cn(
              "min-h-11 rounded-pill border px-5 text-sm font-medium transition-colors duration-[260ms]",
              mode === entry.value
                ? "border-transparent bg-ink font-semibold text-[#0a0a0a]"
                : "border-hairline text-body hover:border-white/35 hover:text-ink",
            )}
          >
            {entry.label}
          </button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="plain"
          arrow={false}
          className="ml-auto"
          onClick={() => startNewChat(mode)}
        >
          <Plus className="size-4" aria-hidden /> New chat
        </Button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* History */}
        <aside className="order-2 lg:order-1">
          <p className="meta">History</p>
          {loadingHistory ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-grey">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Loading conversations…
            </p>
          ) : conversations.length ? (
            <ul className="mt-4 space-y-2">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => void openConversation(conversation)}
                    aria-current={conversationId === conversation.id ? "true" : undefined}
                    className={cn(
                      "w-full rounded-sm border px-4 py-3 text-left transition-colors duration-[260ms]",
                      conversationId === conversation.id
                        ? "border-lime/50 bg-lime/[0.06]"
                        : "border-hairline-soft bg-card hover:border-white/25",
                    )}
                  >
                    <span className="block truncate text-sm font-medium text-ink">
                      {conversation.title}
                    </span>
                    <span className="meta mt-1 block !text-[10px]">
                      {MODES.find((m) => m.value === conversation.mode)?.label ?? "Mentor"} ·{" "}
                      {new Date(conversation.updatedAt).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-grey">
              No conversations yet. Your chats will be saved here, private to your account.
            </p>
          )}
        </aside>

        {/* Chat panel */}
        <section
          aria-label="Mentor conversation"
          className="order-1 flex min-h-[540px] flex-col rounded-md border border-hairline-soft bg-card lg:order-2"
        >
          <div ref={scrollRef} className="max-h-[62svh] flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-start justify-center gap-4 py-10">
                <span className="grid size-12 place-items-center rounded-full border border-hairline text-lime">
                  <MessagesSquare className="size-5" aria-hidden />
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight text-ink uppercase">
                  {MODES.find((m) => m.value === mode)?.hint}
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-grey">
                  Ask anything — or start with one of these. Answers are structured, honest
                  about uncertainty, and saved to your history.
                </p>
              </div>
            ) : (
              messages.map((message, index) =>
                message.role === "user" ? (
                  <div key={index} className="flex justify-end">
                    <div className="max-w-[85%] rounded-md rounded-br-sm bg-ink px-5 py-3.5 text-[15px] leading-relaxed font-medium whitespace-pre-wrap text-[#0a0a0a]">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div key={index} className="max-w-[92%]">
                    <p className="meta mb-2.5 !text-lime">
                      NEXUS mentor{usage?.mode === "demo" ? " · demo sample" : ""}
                    </p>
                    <MarkdownLite content={message.content} />
                  </div>
                ),
              )
            )}
            {sending ? (
              <p className="flex items-center gap-2.5 text-sm text-grey" role="status">
                <Loader2 className="size-4 animate-spin text-lime" aria-hidden />
                {usage?.mode === "demo" ? "Preparing your sample answer…" : "Thinking…"}
              </p>
            ) : null}
          </div>

          <div className="border-t border-hairline-soft p-4 sm:p-5">
            {error ? (
              <p role="alert" className="mb-4 rounded-sm border border-danger/30 bg-danger/[0.05] px-4 py-3 text-sm text-body">
                {error}
              </p>
            ) : null}
            {followUps.length ? (
              <div className="mb-4 flex flex-wrap gap-2">
                {followUps.map((followUp) => (
                  <button
                    key={followUp}
                    type="button"
                    disabled={sending}
                    onClick={() => void send(followUp)}
                    className="min-h-10 rounded-pill border border-hairline px-4 text-[13px] text-body transition-colors duration-[260ms] hover:border-lime/60 hover:text-ink disabled:opacity-50"
                  >
                    {followUp}
                  </button>
                ))}
              </div>
            ) : null}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(draft);
              }}
              className="flex items-end gap-3"
            >
              <div className="flex-1">
                <label htmlFor="mentor-message" className="sr-only">
                  Message your mentor
                </label>
                <textarea
                  id="mentor-message"
                  ref={textareaRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value.slice(0, 4000))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void send(draft);
                    }
                  }}
                  rows={2}
                  placeholder={`Ask the ${MODES.find((m) => m.value === mode)?.label.toLowerCase()} mentor…`}
                  className="w-full resize-none rounded-md border border-hairline bg-card-2 px-5 py-3.5 text-[15px] text-ink transition-colors outline-none placeholder:text-grey-2 hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                />
                <p className="meta mt-2 !text-[10px]">{draft.length}/4000 · Enter to send</p>
              </div>
              <Button type="submit" size="plain" arrow={false} disabled={sending || !draft.trim()} loading={sending}>
                Send <SendHorizonal className="size-4" aria-hidden />
              </Button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
