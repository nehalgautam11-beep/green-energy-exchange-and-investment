"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type ChatMessage = { role: "user" | "assistant"; content: string };

export function ChatbotModal() {
  const MAX_PROMPT_CHARS = 300;
  const COOLDOWN_MS = 1500;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSentAt, setLastSentAt] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (loading) return;
    const now = Date.now();
    if (now - lastSentAt < COOLDOWN_MS) {
      setError("Please wait a moment before sending another message.");
      return;
    }

    const trimmed = message.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_PROMPT_CHARS) {
      setError(`Message too long. Max ${MAX_PROMPT_CHARS} characters.`);
      return;
    }
    if (/https?:\/\//i.test(trimmed) || /<script|<\/script>/i.test(trimmed)) {
      setError("Links and script content are not allowed.");
      return;
    }

    setError("");
    setLastSentAt(now);
    const userMsg = trimmed;
    setMessage("");
    setMessages((m) => [...m, { role: "user", content: userMsg } as ChatMessage].slice(-30));
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg }),
      });
      const { reply } = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: reply } as ChatMessage].slice(-30));
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Sorry, I couldn't connect. Try again." } as ChatMessage,
      ].slice(-30));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-800 bg-gradient-to-br from-amber-400 to-yellow-500 text-2xl shadow-lg transition hover:scale-105"
        aria-label="Open AI Chatbot"
      >
        🤖
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-end bg-black/20 p-4 md:items-center md:justify-center md:p-0"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-emerald-300 bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 text-emerald-50 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-emerald-700 bg-emerald-950/60 px-4 py-3">
                <span className="font-semibold text-emerald-100">
                  AI Mission Console
                </span>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 text-emerald-200 hover:bg-emerald-900"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {messages.length === 0 && (
                  <p className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-3 text-xs text-emerald-200">
                    Allowed commands only: <strong>help</strong>, <strong>cheapest</strong>, <strong>solar</strong>, <strong>biogas</strong>, <strong>wind</strong>, <strong>subsidy</strong>, <strong>roi</strong>, <strong>wallet</strong>, <strong>carbon</strong>, <strong>map</strong>.
                  </p>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-lg px-3 py-2 ${
                      m.role === "user"
                        ? "ml-8 border border-amber-300 bg-amber-100 text-slate-900"
                        : "mr-8 border border-emerald-700 bg-emerald-950/50 text-emerald-100"
                    }`}
                  >
                    <p className="text-sm">{m.content}</p>
                  </div>
                ))}
                {loading && (
                  <div className="mr-8 rounded-lg border border-emerald-700 bg-emerald-950/50 px-3 py-2">
                    <p className="text-sm text-emerald-200">Computing response...</p>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
              <div className="flex gap-2 border-t border-emerald-800 p-3">
                <input
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value.slice(0, MAX_PROMPT_CHARS));
                    if (error) setError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask about energy, ROI, subsidies..."
                  className="min-h-[48px] flex-1 rounded-lg border border-emerald-700 bg-slate-950 px-4 text-sm text-emerald-100"
                />
                <button
                  onClick={send}
                  disabled={loading || !message.trim()}
                  className="min-h-[48px] rounded-lg bg-amber-500 px-4 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-50"
                >
                  Send
                </button>
              </div>
              <div className="px-3 pb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className={error ? "text-red-300" : "text-emerald-300"}>
                    {error || "Rule-based output only. Unsupported inputs return fixed response."}
                  </span>
                  <span className="text-emerald-400">{message.length}/{MAX_PROMPT_CHARS}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
