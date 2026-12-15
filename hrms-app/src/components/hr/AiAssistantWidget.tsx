"use client";
import { useState } from "react";
import { Bot, Sparkles, X } from "lucide-react";

export function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! Ask me about your leave balance, holidays, tax docs, or IT/HR tickets." },
  ]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = input;
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setInput("");
    const res = await fetch("/api/ai-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMsg }),
    });
    const d = await res.json();
    setMessages((m) => [...m, { role: "bot", text: d.reply || "Sorry, I could not process that." }]);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="bg-indigo-600 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm"><Sparkles className="w-4 h-4" /> HRMS AI Assistant</div>
            <button aria-label="Close AI Assistant" onClick={() => setOpen(false)}><X className="w-4 h-4" /></button>
          </div>
          <div className="p-3 h-64 overflow-y-auto space-y-2 text-xs bg-slate-50">
            {messages.map((m, i) => (
              <div key={i} className={`p-2.5 rounded-xl max-w-[85%] ${m.role === "user" ? "bg-indigo-600 text-white ml-auto" : "bg-white border text-slate-800"}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={send} className="p-2 border-t flex gap-2 bg-white">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask HR, IT, Finance..." className="flex-1 px-3 py-1.5 rounded-xl border text-xs" />
            <button type="submit" className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Send</button>
          </form>
        </div>
      ) : (
        <button aria-label="Open AI Assistant" onClick={() => setOpen(true)} className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl flex items-center justify-center">
          <Bot className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
