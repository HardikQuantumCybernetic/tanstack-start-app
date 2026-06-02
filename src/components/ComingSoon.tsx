import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

export function ComingSoon({ icon: Icon, title, desc }: { icon: LucideIcon; title: string; desc: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-[70vh] grid place-items-center"
    >
      <div className="glass rounded-3xl p-12 text-center max-w-lg shadow-elegant">
        <div className="size-16 mx-auto rounded-3xl bg-hero-gradient grid place-items-center shadow-glow animate-float">
          <Icon className="size-7 text-white" />
        </div>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted-foreground">{desc}</p>
        <div className="mt-6 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full glass">
          <Sparkles className="size-3.5 text-primary" />
          Shipping in the next iteration
        </div>
      </div>
    </motion.div>
  );
}
