import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Shield, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_app/admin")({
  component: Admin,
  head: () => ({ meta: [{ title: "Admin · Hardik AI" }] }),
});

function Admin() {
  const { isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAdmin) navigate({ to: "/dashboard" });
  }, [isAdmin, loading, navigate]);

  if (!isAdmin) {
    return (
      <div className="glass rounded-3xl p-10 text-center">
        <AlertTriangle className="size-8 text-amber-500 mx-auto mb-3" />
        <h2 className="font-semibold">Admins only</h2>
        <p className="text-sm text-muted-foreground mt-1">Redirecting…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-hero-gradient grid place-items-center shadow-glow">
          <Shield className="size-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Admin</h1>
          <p className="text-xs text-muted-foreground">System health, AI usage, user management</p>
        </div>
      </motion.div>

      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { label: "Users", value: "—" },
          { label: "AI calls (24h)", value: "—" },
          { label: "Workflows", value: "—" },
        ].map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="glass rounded-3xl p-6 text-sm text-muted-foreground">
        Wire up Cloud analytics and user-management views here.
      </div>
    </div>
  );
}
