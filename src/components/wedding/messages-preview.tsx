"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { acceptMessageSubmit, enterSendsMessage } from "@/lib/domain/composer-key";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function MessagesPreview() {
  const [messages, setMessages] = useState([
    { id: "1", mine: false, body: "Bonjour, le devis est prêt." },
    { id: "2", mine: true, body: "Merci, nous le regardons ce soir." },
    { id: "3", mine: false, body: "Dites-nous si vous avez une question." },
  ]);
  const [draft, setDraft] = useState("");

  function send() {
    if (!acceptMessageSubmit({ body: draft, pending: false, locked: false })) return;
    setMessages((current) => [...current, { id: String(Date.now()), mine: true, body: draft.trim() }]);
    setDraft("");
  }

  return (
    <div data-vow-thread className="fixed inset-0 z-30 flex h-dvh min-h-0 flex-col overflow-hidden bg-ivory text-ink">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-3">
        <p className="font-medium">Studio Lumière</p>
        <ThemeToggle />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className="flex min-h-full flex-col justify-end gap-2">
          {messages.map((message) => (
            <article key={message.id} className={`flex ${message.mine ? "justify-end" : "justify-start"}`}>
              <div className={message.mine ? "max-w-[78%] rounded-[20px] bg-ink px-4 py-2.5 text-ivory" : "max-w-[78%] rounded-[20px] bg-accent-soft px-4 py-2.5 text-ink"}>
                <p className="whitespace-pre-wrap text-base leading-6">{message.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
      <form
        className="flex shrink-0 items-end gap-2 border-t border-line bg-ivory px-3 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label className="sr-only" htmlFor="preview-body">Message</label>
        <textarea
          id="preview-body"
          rows={1}
          value={draft}
          enterKeyHint="send"
          placeholder="Écrire un message…"
          className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-4 py-2 text-base text-ink outline-none"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (!enterSendsMessage({ key: event.key, shiftKey: event.shiftKey, isComposing: event.nativeEvent.isComposing, keyCode: event.nativeEvent.keyCode, repeat: event.repeat })) return;
            event.preventDefault();
            send();
          }}
        />
        <button type="submit" aria-label="Envoyer" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f6f1e8] text-[#121417]">
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}
