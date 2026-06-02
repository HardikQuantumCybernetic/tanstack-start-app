import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Send, Sparkles, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { generateEmailTemplate, sendEmail } from "@/lib/resend.functions";

export const Route = createFileRoute("/_app/resend")({
  head: () => ({
    meta: [
      { title: "Resend — Hardik AI Workspace" },
      { name: "description", content: "AI-generate and send transactional emails via Resend." },
    ],
  }),
  component: ResendPage,
});

function ResendPage() {
  const gen = useServerFn(generateEmailTemplate);
  const snd = useServerFn(sendEmail);

  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("friendly professional");
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("Hardik <onboarding@resend.dev>");

  const genMut = useMutation({
    mutationFn: () => gen({ data: { topic, tone } }),
    onSuccess: (d) => {
      setSubject(d.subject);
      setHtml(d.html);
      toast.success("Template generated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendMut = useMutation({
    mutationFn: () => snd({ data: { to, from, subject, html } }),
    onSuccess: () => toast.success(`Email sent to ${to}`),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <div className="size-12 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <Send className="size-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Resend</h1>
          <p className="text-sm text-muted-foreground">AI-generated transactional emails, sent via Resend.</p>
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold flex items-center gap-2"><Sparkles className="size-4" /> Generate</h2>
          <div className="space-y-2">
            <Label htmlFor="topic">Topic / brief</Label>
            <Textarea
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Welcome email for new signups, mention onboarding video and quick-start guide…"
              rows={4}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tone">Tone</Label>
            <Input id="tone" value={tone} onChange={(e) => setTone(e.target.value)} />
          </div>
          <Button onClick={() => genMut.mutate()} disabled={!topic.trim() || genMut.isPending} className="w-full">
            {genMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Generate with AI
          </Button>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold flex items-center gap-2"><Mail className="size-4" /> Send</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input id="from" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to">To</Label>
              <Input id="to" type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="user@example.com" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="html">HTML body</Label>
            <Textarea id="html" value={html} onChange={(e) => setHtml(e.target.value)} rows={8} className="font-mono text-xs" />
          </div>
          <Button
            onClick={() => sendMut.mutate()}
            disabled={!to || !subject || !html || sendMut.isPending}
            className="w-full"
          >
            {sendMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Send email
          </Button>
        </Card>
      </div>

      {html && (
        <Card className="p-5 space-y-2">
          <h2 className="font-semibold">Preview</h2>
          <div className="rounded-xl border bg-white p-4 overflow-auto max-h-[600px]">
            <iframe title="email-preview" className="w-full min-h-[400px] border-0" srcDoc={html} />
          </div>
        </Card>
      )}
    </div>
  );
}
