"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Flower } from "@/components/flower";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LabelTag } from "@/components/label-tag";

const isDevMode =
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder");

export function Landing() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTimeout(() => setVisible(true), 100);

    // Check if already authenticated (skip in dev mode)
    if (!isDevMode) {
      import("@/lib/supabase/client").then(({ createClient }) => {
        const supabase = createClient();
        supabase.auth.getUser().then(({ data: { user } }) => {
          if (user) router.push("/new");
        });
      });
    }
  }, [router]);

  async function handleMagicLink() {
    if (!email) return;
    setLoading(true);
    setError(null);

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      setLoading(false);
      if (error) {
        setError(error.message);
      } else {
        setSent(true);
      }
    } catch {
      setLoading(false);
      setError("Auth not configured in dev mode");
    }
  }

  return (
    <div className="min-h-screen relative">
      {/* Grid background */}
      <div className="grid-bg fixed inset-0 z-0 pointer-events-none" />

      <div
        className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 transition-all duration-[900ms] ease-out"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "none" : "translateY(16px)",
        }}
      >
        <Flower size={28} />

        <h1 className="font-serif text-[min(11vw,120px)] font-normal tracking-[-0.04em] leading-none mt-4">
          bridge
        </h1>

        <p className="font-sans text-[15px] text-bridge-secondary mt-5 text-center leading-relaxed">
          Point at what confuses you.
          <br />
          AI gets the answers from the right person.
        </p>

        <Button
          onClick={() => router.push("/new")}
          variant="outline"
          className="mt-11 px-7 py-[11px] h-auto text-xs font-semibold uppercase tracking-[0.05em] border-[1.5px] border-foreground rounded-none hover:bg-foreground hover:text-background transition-colors"
        >
          Start a Bridge
        </Button>

        {!isDevMode && (
          <>
            {!showAuth ? (
              <button
                onClick={() => setShowAuth(true)}
                className="mt-4 font-sans text-[11px] text-bridge-muted hover:text-foreground transition-colors"
              >
                Sign in with email
              </button>
            ) : !sent ? (
              <div className="mt-4 w-full max-w-xs animate-slide-up">
                <LabelTag className="mb-2 block">Sign in</LabelTag>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleMagicLink()}
                    className="flex-1 rounded-none border-foreground/20 focus-visible:ring-primary"
                    autoFocus
                  />
                  <Button
                    onClick={handleMagicLink}
                    disabled={!email || loading}
                    className="rounded-none px-6 text-xs font-semibold uppercase tracking-[0.05em]"
                  >
                    {loading ? "..." : "Go"}
                  </Button>
                </div>
                {error && (
                  <p className="text-xs text-destructive mt-2">{error}</p>
                )}
                <p className="text-[11px] text-bridge-muted mt-3">
                  We&apos;ll send a magic link. No password needed.
                </p>
              </div>
            ) : (
              <div className="mt-4 w-full max-w-xs text-center animate-slide-up">
                <div className="p-4 bg-bridge-accent-light border border-bridge-accent/20">
                  <p className="font-sans text-sm text-foreground">
                    Check your email
                  </p>
                  <p className="font-sans text-xs text-bridge-secondary mt-1">
                    We sent a magic link to{" "}
                    <span className="font-semibold">{email}</span>
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        <div className="absolute bottom-9 flex gap-8 font-sans text-[11px] text-bridge-muted">
          <span>No account needed to respond</span>
          <span className="text-bridge-faint">·</span>
          <span>Start from a doc, a thought, or anything</span>
        </div>
      </div>
    </div>
  );
}
