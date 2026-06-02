import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Bot, Workflow, Shield, Zap, Mail, Calendar, FileText, Search, MessageCircle, Mic } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { Moon, Sun } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Hardik AI Workspace — Control Your Workspace with AI" },
      { name: "description", content: "An AI-first operating system for students: Gmail, Calendar, Docs, SEO, Telegram, and automation — controlled by one assistant." },
    ],
  }),
});

const features = [
  { icon: Bot, title: "Multi-Agent AI", desc: "Specialized agents for email, SEO, docs, calendar, slides, sheets, Telegram & more." },
  { icon: Workflow, title: "Visual Automation", desc: "Chain triggers and actions. \"When email arrives → summarize → send to Telegram\"." },
  { icon: Mic, title: "Voice Workspace", desc: "Siri-grade voice assistant with continuous conversation and tool calling." },
  { icon: Shield, title: "Permission Layer", desc: "AI always asks before sending, deleting, or broadcasting. You stay in control." },
  { icon: Zap, title: "Real-Time Streaming", desc: "ChatGPT-level UX with streaming responses, file uploads, and PDF analysis." },
  { icon: Search, title: "SEO Intelligence", desc: "Search Console insights, keyword discovery and auto-generated reports." },
];

const integrations = [
  { icon: Mail, label: "Gmail" },
  { icon: Calendar, label: "Calendar" },
  { icon: FileText, label: "Docs" },
  { icon: Search, label: "Search Console" },
  { icon: MessageCircle, label: "Telegram" },
  { icon: Sparkles, label: "AI Models" },
];

function Landing() {
  const { resolved, setTheme } = useTheme();
  return (
    <div className="min-h-screen bg-background bg-mesh overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-4 inset-x-4 z-50 max-w-6xl mx-auto">
        <div className="glass rounded-2xl px-5 py-3 flex items-center justify-between shadow-elegant">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <div className="size-8 rounded-xl bg-hero-gradient grid place-items-center shadow-glow">
              <Sparkles className="size-4 text-white" />
            </div>
            <span>Hardik AI</span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition">Features</a>
            <a href="#agents" className="hover:text-foreground transition">Agents</a>
            <a href="#integrations" className="hover:text-foreground transition">Integrations</a>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setTheme(resolved === "dark" ? "light" : "dark")} className="size-9 rounded-xl hover:bg-accent grid place-items-center">
              {resolved === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <Link to="/assistant" className="px-4 py-2 rounded-xl bg-hero-gradient text-white text-sm font-medium shadow-glow hover:opacity-90 transition">
              Launch App
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-40 pb-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs font-medium mb-8"
          >
            <span className="size-2 rounded-full bg-hero-gradient animate-pulse-glow" />
            AI Workspace for Students · v1.0
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]"
          >
            Control Your Entire <br />
            <span className="text-gradient">Workspace Using AI</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto"
          >
            Manage Google Workspace, emails, SEO, documents, Telegram and automation using one conversational AI assistant.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-10 flex items-center justify-center gap-3"
          >
            <Link to="/assistant" className="group inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-hero-gradient text-white font-medium shadow-glow hover:scale-[1.02] transition">
              Get Started <ArrowRight className="size-4 group-hover:translate-x-1 transition" />
            </Link>
            <Link to="/dashboard" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl glass font-medium hover:bg-accent transition">
              Open Dashboard
            </Link>
          </motion.div>

          {/* Hero preview card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-20 glass rounded-3xl p-3 shadow-elegant mx-auto max-w-4xl"
          >
            <div className="rounded-2xl bg-card/60 p-8 border border-border">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-10 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow animate-pulse-glow">
                  <Sparkles className="size-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Hardik AI</p>
                  <p className="font-medium">How can I help you today?</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-left">
                {["Create an internship report", "Summarize my unread emails", "Schedule exam prep this week", "Send Telegram daily Hacker News digest"].map((p) => (
                  <div key={p} className="px-4 py-3 rounded-xl bg-muted/50 hover:bg-accent transition text-sm cursor-pointer">
                    {p}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Built like a billion-dollar SaaS</h2>
            <p className="mt-4 text-muted-foreground text-lg">Every workspace surface, unified under one intelligent layer.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="glass rounded-3xl p-6 hover:shadow-glow transition group"
              >
                <div className="size-12 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow mb-5 group-hover:scale-110 transition">
                  <f.icon className="size-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section id="integrations" className="py-24 px-6">
        <div className="max-w-5xl mx-auto glass rounded-3xl p-12 text-center shadow-elegant">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">One assistant. Every tool you use.</h2>
          <p className="mt-3 text-muted-foreground">Native integrations across your entire workflow.</p>
          <div className="mt-10 grid grid-cols-3 md:grid-cols-6 gap-4">
            {integrations.map((i) => (
              <div key={i.label} className="flex flex-col items-center gap-2 p-4 rounded-2xl hover:bg-accent transition">
                <div className="size-12 rounded-2xl glass grid place-items-center">
                  <i.icon className="size-5" />
                </div>
                <span className="text-xs text-muted-foreground">{i.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-32 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight">
            Ready to <span className="text-gradient">level up</span>?
          </h2>
          <p className="mt-5 text-lg text-muted-foreground">Join students using AI to study smarter, automate the boring stuff, and ship more.</p>
          <Link to="/assistant" className="inline-flex items-center gap-2 mt-8 px-7 py-3.5 rounded-2xl bg-hero-gradient text-white font-medium shadow-glow hover:scale-[1.02] transition">
            Launch Hardik AI <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="py-10 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© 2026 Hardik AI Workspace</p>
          <p>Crafted for students who think differently.</p>
        </div>
      </footer>
    </div>
  );
}
