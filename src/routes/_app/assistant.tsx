import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, Mic, Paperclip, User } from "lucide-react";
import { sendChat } from "@/lib/chat.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/_app/assistant")({
  component: Assistant,
  head: () => ({ meta: [{ title: "AI Assistant · Hardik AI" }] }),
});

type Msg = { role: "user" | "assistant"; content: string };

const suggestions = [
  "Create an internship report",
  "Summarize my unread emails",
  "Plan a study routine for finals",
  "Draft a Telegram digest of today's tech news",
];

function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [useContext, setUseContext] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chat = useServerFn(sendChat);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await chat({ data: { messages: next, useContext } });
      setMessages([...next, { role: "assistant", content: res.content }]);
    } catch (e) {
      setMessages([...next, { role: "assistant", content: "Sorry — I hit an error reaching the AI. Try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      <div className="flex items-center gap-3 mb-6">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow animate-pulse-glow">
          <Sparkles className="size-5 text-white" />
        </div>
        <div className="flex-1">
          <h1 className="text-xl font-semibold">AI Assistant</h1>
          <p className="text-xs text-muted-foreground">Powered by Lovable AI · Gemini 2.5 Flash</p>
        </div>
        <label className="flex items-center gap-2 text-xs glass rounded-full px-3 py-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useContext}
            onChange={(e) => setUseContext(e.target.checked)}
            className="accent-primary"
          />
          <span className="hidden sm:inline">Use my Gmail + Calendar</span>
          <span className="sm:hidden">Live data</span>
        </label>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto pr-2 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="size-16 rounded-3xl bg-hero-gradient grid place-items-center shadow-glow mb-5 animate-float">
              <Sparkles className="size-7 text-white" />
            </div>
            <h2 className="text-2xl font-semibold">How can I help you today?</h2>
            <p className="text-muted-foreground mt-2">Ask anything, or try a suggestion below.</p>
            <div className="mt-8 grid sm:grid-cols-2 gap-2 w-full max-w-2xl">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="px-4 py-3 rounded-2xl glass text-sm text-left hover:bg-accent transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "assistant" && (
                <div className="size-8 rounded-xl bg-hero-gradient grid place-items-center shadow-glow shrink-0">
                  <Sparkles className="size-4 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === "user"
                    ? "bg-hero-gradient text-white shadow-glow"
                    : "glass"
                }`}
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="size-8 rounded-xl bg-accent grid place-items-center shrink-0">
                  <User className="size-4" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
            <div className="size-8 rounded-xl bg-hero-gradient grid place-items-center shadow-glow">
              <Sparkles className="size-4 text-white" />
            </div>
            <div className="glass px-4 py-3 rounded-2xl flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-2 rounded-full bg-foreground/50"
                  style={{ animation: `pulse-glow 1.2s ease-in-out ${i * 0.15}s infinite` }}
                />
              ))}
            </div>
          </motion.div>
        )}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="mt-4 glass rounded-3xl p-2 flex items-center gap-2 shadow-elegant"
      >
        <button type="button" className="size-10 rounded-2xl hover:bg-accent grid place-items-center text-muted-foreground">
          <Paperclip className="size-4" />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message Hardik AI..."
          className="flex-1 bg-transparent outline-none text-sm px-2"
        />
        <button type="button" className="size-10 rounded-2xl hover:bg-accent grid place-items-center text-muted-foreground">
          <Mic className="size-4" />
        </button>
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="size-10 rounded-2xl bg-hero-gradient grid place-items-center text-white shadow-glow disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 transition"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
