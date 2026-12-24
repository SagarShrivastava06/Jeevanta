"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Send, Siren, Stethoscope, Trash2 } from "lucide-react";
import type { UserProfile } from "@/types/healthcare";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

function createChatId(prefix: "u" | "a"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const STARTER_PROMPTS = [
  "What do Hemoglobin and WBC mean on a CBC lab report?",
  "What questions should I ask my cardiologist at an annual checkup?",
  "How should I prepare for a fasting lipid panel?",
  "What basic supplies belong in a home first-aid kit?",
];

interface AiAssistantPanelProps {
  user: UserProfile;
  onOpenSos: () => void;
}

export default function AiAssistantPanel({
  user,
  onOpenSos,
}: AiAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError("");
    const userMsg: ChatMessage = {
      id: createChatId("u"),
      role: "user",
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          contextNote: `Blood group: ${user.bloodGroup || "unspecified"}.`,
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        setError(
          payload.error ?? "Unable to reach the healthcare assistant right now."
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: createChatId("a"),
          role: "assistant",
          content: payload.reply as string,
        },
      ]);
    } catch {
      setError("Network error while contacting the healthcare assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Health Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            General health education, lab terminology explanations, and appointment
            preparation powered by Gemini on the server.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError("");
            }}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Safety Notice */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center">
        <span className="flex items-start gap-2">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C81]" aria-hidden="true" />
          Informational guidance only — never a substitute for medical diagnosis,
          prescriptions, or emergency care.
        </span>
        <button
          type="button"
          onClick={onOpenSos}
          className="inline-flex w-fit shrink-0 items-center gap-1.5 font-semibold text-red-700 hover:underline"
        >
          <Siren className="h-3.5 w-3.5" aria-hidden="true" />
          Open Emergency SOS
        </button>
      </div>

      {/* Conversation Area */}
      <div className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {messages.length === 0 ? (
            <div className="py-8">
              <p className="text-sm font-medium text-slate-900">
                How can Jeevanta Health Guide help you prepare today?
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Select a common question or type your own below.
              </p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs leading-5 font-medium text-slate-700 transition-colors hover:border-[#0F4C81] hover:bg-sky-50/50 hover:text-slate-900"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    msg.role === "user"
                      ? "bg-[#0F4C81] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  <p className="mb-1 text-[11px] font-medium opacity-75">
                    {msg.role === "user" ? user.fullName : "Jeevanta Health Guide"}
                  </p>
                  <div className="whitespace-pre-line">{msg.content}</div>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-[#0F4C81]" aria-hidden="true" />
                Drafting response...
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 border-t border-slate-200 bg-slate-50/70 p-4"
        >
          <label htmlFor="assistant-input" className="sr-only">
            Ask a health information question
          </label>
          <textarea
            id="assistant-input"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendQuestion(input);
              }
            }}
            placeholder="Ask about lab terms, appointment prep, or preventive care..."
            className="max-h-28 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F4C81] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A63] disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
