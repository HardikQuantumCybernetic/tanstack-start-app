import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Settings as SettingsIcon, Moon, Sun, Monitor, Bell, Key, Sparkles, User, Save } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import faviconAsset from "@/assets/hardik-avatar.png.asset.json";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Hardik AI Workspace" },
      { name: "description", content: "Theme, AI models, notifications and workspace preferences." },
    ],
  }),
  component: SettingsPage,
});

const MODELS = [
  { v: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (fast, free)" },
  { v: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { v: "google/gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite" },
  { v: "openai/gpt-5-mini", label: "GPT-5 Mini" },
  { v: "openai/gpt-5", label: "GPT-5" },
];

type Prefs = {
  model: string;
  emailNotif: boolean;
  pushNotif: boolean;
  digestNotif: boolean;
  density: "comfortable" | "compact";
  startPage: string;
};

const DEFAULT_PREFS: Prefs = {
  model: "google/gemini-2.5-flash",
  emailNotif: true,
  pushNotif: false,
  digestNotif: true,
  density: "comfortable",
  startPage: "/dashboard",
};

function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, profile, refresh } = useAuth();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("workspace-prefs");
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {}
  }, []);

  useEffect(() => {
    setDisplayName(profile?.display_name ?? "Hardik");
    setBio(profile?.bio ?? "Founder & developer building an AI-first workspace.");
  }, [profile]);

  const update = <K extends keyof Prefs>(k: K, v: Prefs[K]) => {
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    localStorage.setItem("workspace-prefs", JSON.stringify(next));
    toast.success("Preference saved");
  };

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      display_name: displayName,
      bio,
      avatar_url: faviconAsset.url,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    await refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="flex items-center gap-3">
        <div className="size-12 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <SettingsIcon className="size-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">Workspace, AI and account preferences.</p>
        </div>
      </header>

      {/* Developer profile */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><User className="size-4" /> Developer profile</h2>
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <Avatar className="size-24 ring-2 ring-primary/30 shadow-glow">
            <AvatarImage src={faviconAsset.url} alt="Hardik" />
            <AvatarFallback>HK</AvatarFallback>
          </Avatar>
          <div className="flex-1 w-full space-y-3">
            <div className="space-y-2">
              <Label htmlFor="dn">Display name</Label>
              <Input id="dn" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} />
            </div>
            <div className="text-xs text-muted-foreground">{user?.email}</div>
            <Button onClick={saveProfile} disabled={saving}>
              <Save className="size-4" /> {saving ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Theme */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold">Theme</h2>
        <div className="grid grid-cols-3 gap-2 max-w-md">
          {([
            { v: "light", icon: Sun, label: "Light" },
            { v: "dark", icon: Moon, label: "Dark" },
            { v: "system", icon: Monitor, label: "System" },
          ] as const).map(({ v, icon: Icon, label }) => (
            <button
              key={v}
              onClick={() => setTheme(v)}
              className={`p-3 rounded-xl border text-sm flex flex-col items-center gap-1.5 transition ${
                theme === v ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-accent"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* AI model */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Sparkles className="size-4" /> AI model</h2>
        <p className="text-sm text-muted-foreground">Default model used across the assistant, docs, sheets and email generators.</p>
        <Select value={prefs.model} onValueChange={(v) => update("model", v)}>
          <SelectTrigger className="max-w-md"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MODELS.map((m) => <SelectItem key={m.v} value={m.v}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </Card>

      {/* Notifications */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Bell className="size-4" /> Notifications</h2>
        {([
          { k: "emailNotif" as const, label: "Email notifications", desc: "Receive replies, mentions and alerts in your inbox." },
          { k: "pushNotif" as const, label: "Browser push", desc: "Show desktop notifications for high-priority events." },
          { k: "digestNotif" as const, label: "Daily digest", desc: "A morning briefing summarizing your day." },
        ]).map(({ k, label, desc }) => (
          <div key={k} className="flex items-start justify-between gap-4 py-2">
            <div>
              <div className="text-sm font-medium">{label}</div>
              <div className="text-xs text-muted-foreground">{desc}</div>
            </div>
            <Switch checked={prefs[k]} onCheckedChange={(v) => update(k, v)} />
          </div>
        ))}
      </Card>

      {/* Workspace */}
      <Card className="p-5 space-y-4">
        <h2 className="font-semibold">Workspace</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Density</Label>
            <Select value={prefs.density} onValueChange={(v) => update("density", v as Prefs["density"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="comfortable">Comfortable</SelectItem>
                <SelectItem value="compact">Compact</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Start page</Label>
            <Select value={prefs.startPage} onValueChange={(v) => update("startPage", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="/dashboard">Dashboard</SelectItem>
                <SelectItem value="/assistant">AI Assistant</SelectItem>
                <SelectItem value="/gmail">Gmail</SelectItem>
                <SelectItem value="/calendar">Calendar</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* API keys */}
      <Card className="p-5 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Key className="size-4" /> API keys & integrations</h2>
        <p className="text-sm text-muted-foreground">
          Your integrations (Gmail, Calendar, Docs, Slides, Resend, Telegram) are securely managed through Lovable Cloud.
          To add, rotate or revoke an integration, open the connector panel.
        </p>
        <div className="text-xs text-muted-foreground">
          Lovable AI is included — no API key needed.
        </div>
      </Card>
    </div>
  );
}
