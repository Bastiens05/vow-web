"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { acceptMessageSubmit, enterSendsMessage } from "@/lib/domain/composer-key";
import { consumeCopilotDraft } from "@/lib/domain/copilot";
import { formatDateTime } from "@/lib/domain/format";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/server/actions/space";
import type { MessageView } from "@/server/data";

export function MessageThread({
  weddingId,
  vendorUserId,
  messages,
}: {
  weddingId: string;
  vendorUserId: string;
  messages: MessageView[];
}) {
  const router = useRouter();
  const action = sendMessage.bind(null, weddingId, vendorUserId);
  const [state, formAction, pending] = useActionState(action, {});
  const [optimistic, setOptimistic] = useState<MessageView[]>([]);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const draftKey = `vow-draft:${weddingId}:${vendorUserId}`;
  const shown = [...messages, ...optimistic.filter((item) => !messages.some((message) => message.body === item.body && message.mine))];

  const sawPending = useRef(false);
  useEffect(() => {
    if (pending) sawPending.current = true;
    else if (sawPending.current) {
      sawPending.current = false;
      sending.current = false;
    }
  }, [pending]);

  useEffect(() => {
    if (!state.error) return;
    setOptimistic((current) => current.filter((item) => !item.id.startsWith("local-")));
  }, [state.error]);

  useEffect(() => {
    function placeDraft() {
      const stored = consumeCopilotDraft(sessionStorage, weddingId, vendorUserId);
      if (stored && bodyRef.current) bodyRef.current.value = stored;
    }
    placeDraft();
    function onDraft(event: Event) {
      const detail = (event as CustomEvent<{ weddingId?: string; vendorUserId?: string }>).detail;
      if (detail?.weddingId !== weddingId || detail.vendorUserId !== vendorUserId) return;
      placeDraft();
    }
    window.addEventListener("vow-copilot-draft", onDraft);
    return () => window.removeEventListener("vow-copilot-draft", onDraft);
  }, [draftKey, weddingId, vendorUserId]);

  function sendNow(text: string) {
    const body = text.trim();
    if (!body || sending.current) return;
    sending.current = true;
    setOptimistic((current) => [
      ...current,
      { id: `local-${Date.now()}`, body, createdAt: new Date().toISOString(), authorId: "me", authorName: "Vous", mine: true },
    ]);
    const data = new FormData();
    data.set("body", body);
    startTransition(() => {
      formAction(data);
    });
  }

  useEffect(() => {
    const stored = sessionStorage.getItem(`vow-quick-send:${weddingId}`);
    if (stored) {
      sessionStorage.removeItem(`vow-quick-send:${weddingId}`);
      sendNow(stored);
    }
    function onQuick(event: Event) {
      const detail = (event as CustomEvent<{ weddingId?: string; body?: string }>).detail;
      if (detail?.weddingId !== weddingId || !detail.body) return;
      sendNow(detail.body);
    }
    window.addEventListener("vow-quick-reply", onQuick);
    return () => window.removeEventListener("vow-quick-reply", onQuick);
  }, [weddingId]);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    const channel = supabase.channel(`messages:${weddingId}:${vendorUserId}`);
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session?.access_token) await supabase.realtime.setAuth(data.session.access_token);
      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `wedding_id=eq.${weddingId}` },
          () => router.refresh(),
        )
        .subscribe();
    })();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [router, weddingId, vendorUserId]);

  useEffect(() => {
    const list = listRef.current;
    const viewport = window.visualViewport;
    const pin = () => {
      if (!list) return;
      list.scrollTop = list.scrollHeight;
    };
    pin();
    viewport?.addEventListener("resize", pin);
    return () => viewport?.removeEventListener("resize", pin);
  }, [shown.length]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ivory">
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <div className="flex min-h-full flex-col justify-end gap-2">
        {shown.length === 0 ? <p className="text-base text-ink">Écrivez le premier message.</p> : null}
        {shown.map((message) => (
          <article key={message.id} className={`flex w-full ${message.mine ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[78%]">
              <div className={message.mine ? "rounded-[20px] bg-ink px-4 py-2.5 text-ivory" : "rounded-[20px] bg-accent-soft px-4 py-2.5 text-ink"}>
                <p className="whitespace-pre-wrap text-base leading-6">{message.body}</p>
              </div>
              <p className={`mt-1 text-xs text-muted ${message.mine ? "text-right" : ""}`}>{formatDateTime(message.createdAt)}</p>
            </div>
          </article>
        ))}
        </div>
      </div>
      {state.error ? <div className="px-4 pb-2"><Alert>{state.error}</Alert></div> : null}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const body = String(data.get("body") ?? "").trim();
          if (!acceptMessageSubmit({ body, pending, locked: sending.current })) return;
          sending.current = true;
          if (bodyRef.current) bodyRef.current.value = "";
          setOptimistic((current) => [
            ...current,
            { id: `local-${Date.now()}`, body, createdAt: new Date().toISOString(), authorId: "me", authorName: "Vous", mine: true },
          ]);
          startTransition(() => {
            formAction(data);
          });
        }}
        className="flex shrink-0 items-end gap-2 border-t border-line bg-ivory px-3 py-2"
      >
        <label className="sr-only" htmlFor="chat-body">Message</label>
        <textarea
          id="chat-body"
          ref={bodyRef}
          name="body"
          rows={1}
          required
          placeholder="Écrire un message…"
          enterKeyHint="send"
          disabled={pending}
          className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-4 py-2 text-base text-ink outline-none placeholder:text-[#c8c2b8] disabled:opacity-60"
          onKeyDown={(event) => {
            if (
              !enterSendsMessage({
                key: event.key,
                shiftKey: event.shiftKey,
                isComposing: event.nativeEvent.isComposing,
                keyCode: event.nativeEvent.keyCode,
                repeat: event.repeat,
              })
            ) {
              return;
            }
            event.preventDefault();
            if (!acceptMessageSubmit({ body: event.currentTarget.value, pending, locked: sending.current })) return;
            event.currentTarget.form?.requestSubmit();
          }}
        />
        <button
          type="submit"
          aria-label="Envoyer"
          disabled={pending}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f6f1e8] text-[#121417] disabled:opacity-50"
        >
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </form>
    </div>
  );
}

