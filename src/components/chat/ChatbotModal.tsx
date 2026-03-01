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
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500 text-2xl shadow-lg transition hover:bg-amber-600"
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
              className="flex h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-yellow-200 bg-white shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-yellow-200 bg-yellow-50 px-4 py-3">
                <span className="font-semibold text-slate-900">
                  AI Assistant
                </span>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 text-slate-600 hover:bg-yellow-100"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && (
                  <p className="text-sm text-slate-600">
                    Ask: &quot;Cheapest biogas?&quot; • &quot;ROI &gt;15%?&quot; •
                    &quot;Subsidy eligible?&quot;
                  </p>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-lg px-3 py-2 ${
                      m.role === "user"
                        ? "ml-8 bg-amber-100"
                        : "mr-8 bg-slate-100"
                    }`}
                  >
                    <p className="text-sm">{m.content}</p>
                  </div>
                ))}
                {loading && (
                  <div className="mr-8 rounded-lg bg-yellow-100 px-3 py-2">
                    <p className="text-sm text-slate-700">Thinking...</p>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
              <div className="flex gap-2 border-t border-yellow-200 p-3">
                <input
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value.slice(0, MAX_PROMPT_CHARS));
                    if (error) setError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask about energy, ROI, subsidies..."
                  className="min-h-[48px] flex-1 rounded-lg border border-slate-300 bg-white px-4 text-sm"
                />
                <button
                  onClick={send}
                  disabled={loading || !message.trim()}
                  className="min-h-[48px] rounded-lg bg-emerald-600 px-4 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Send
                </button>
              </div>
              <div className="px-3 pb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className={error ? "text-red-600" : "text-slate-600"}>
                    {error || "No links/scripts. Keep prompts concise."}
                  </span>
                  <span className="text-slate-500">{message.length}/{MAX_PROMPT_CHARS}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
