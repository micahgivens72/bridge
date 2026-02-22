"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

const isDevMode =
  typeof window !== "undefined" &&
  (!process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder"));

/**
 * Floating dev navigation for demo purposes.
 * Shows skip buttons to jump between pages.
 */
export function DevNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [lastBridgeId, setLastBridgeId] = useState<string | null>(null);
  const [lastToken, setLastToken] = useState<string | null>(null);
  const [minimized, setMinimized] = useState(false);

  // Listen for bridge creation to capture the ID and token
  useEffect(() => {
    const stored = sessionStorage.getItem("dev-last-bridge");
    if (stored) {
      try {
        const { bridgeId, token } = JSON.parse(stored);
        setLastBridgeId(bridgeId);
        setLastToken(token);
      } catch {
        // ignore
      }
    }

    const handler = (e: CustomEvent) => {
      setLastBridgeId(e.detail.bridgeId);
      setLastToken(e.detail.token);
      sessionStorage.setItem("dev-last-bridge", JSON.stringify(e.detail));
    };

    window.addEventListener("dev-bridge-created" as string, handler as EventListener);
    return () =>
      window.removeEventListener("dev-bridge-created" as string, handler as EventListener);
  }, []);

  if (!isDevMode) return null;

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className="fixed bottom-4 right-4 z-50 w-8 h-8 bg-bridge-text text-bridge-bg rounded-full flex items-center justify-center font-mono text-xs hover:opacity-80 transition-opacity"
        title="Show dev nav"
      >
        D
      </button>
    );
  }

  const pages = [
    { label: "Home", path: "/" },
    { label: "New Bridge", path: "/new" },
    ...(lastBridgeId
      ? [{ label: "Bridge View", path: `/bridge/${lastBridgeId}` }]
      : []),
    ...(lastToken
      ? [{ label: "Expert View", path: `/respond/${lastToken}` }]
      : []),
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-bridge-text text-bridge-bg p-3 shadow-lg max-w-[200px]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[10px] uppercase tracking-wider opacity-60">
          Dev Nav
        </span>
        <button
          onClick={() => setMinimized(true)}
          className="text-[10px] opacity-60 hover:opacity-100"
        >
          -
        </button>
      </div>
      <div className="space-y-1">
        {pages.map((page) => (
          <button
            key={page.path}
            onClick={() => router.push(page.path)}
            className={`block w-full text-left px-2 py-1.5 font-sans text-xs transition-colors ${
              pathname === page.path
                ? "bg-white/20 text-white"
                : "text-white/70 hover:text-white hover:bg-white/10"
            }`}
          >
            {page.label}
          </button>
        ))}
      </div>
    </div>
  );
}
