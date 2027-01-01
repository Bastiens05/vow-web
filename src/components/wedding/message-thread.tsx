"use client";

import type { KeyboardEvent } from "react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { acceptMessageSubmit, enterSendsMessage, hasTouchKeyboard } from "@/lib/domain/composer-key";
import { formatDateTime } from "@/lib/domain/format";
import { decodeMessageBody } from "@/lib/domain/message-codec";
import { createClient } from "@/lib/supabase/client";
import { sendMessage } from "@/server/actions/space";
import type { MessageView } from "@/server/data";

export function MessageThread({
  weddingId,
  vendorUserId,
  userId,
  messages,
  avatars = {},
  variant = "default",
  placeholder = "Écrire un message…",
  showAuthors = false,
  channel = "couple",
  menuHref,
}: {
  weddingId: string;
  vendorUserId: string;
  userId?: string;
  messages: MessageView[];
  avatars?: Record<string, string | null>;
  variant?: "default" | "mockup";
  placeholder?: string;
  showAuthors?: boolean;
  channel?: "couple" | "team";
  menuHref?: string;
}) {
  const [pendingFile, setPendingFile] = useState<{ path: string; name: string; mime: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const action = sendMessage.bind(null, weddingId, vendorUserId);
  const [state, formAction, pending] = useActionState(action, {});
  const [optimistic, setOptimistic] = useState<MessageView[]>([]);
  const bottom = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);
  const draftKey = `vow-draft:${weddingId}:${vendorUserId}`;
  const shown = [...messages, ...optimistic.filter((item) => !messages.some((message) => message.body === item.body && message.mine))];

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [shown.length]);

  useEffect(() => {
    const stored = sessionStorage.getItem(draftKey);
    if (stored && bodyRef.current && bodyRef.current.value.trim().length === 0) {
      bodyRef.current.value = stored;
      sessionStorage.removeItem(draftKey);
    }
  }, [draftKey]);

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
          (payload) => {
            const row = payload.new as { id?: string; body?: string; author_id?: string; created_at?: string };
            if (!row?.id || !row.body) return;
            const decoded = decodeMessageBody(row.body);
            setOptimistic((current) =>
              current.some((item) => item.id === row.id)
                ? current
                : [
                    ...current,
                    {
                      id: row.id!,
                      body: decoded.text || decoded.file?.name || "",
                      createdAt: row.created_at ?? new Date().toISOString(),
                      authorId: row.author_id ?? "",
                      mine: Boolean(userId && row.author_id === userId),
                      authorName: "",
                    },
                  ],
            );
          },
        )
        .subscribe();
    })();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId, weddingId, vendorUserId]);

  async function submit(formData: FormData) {
    const body = String(formData.get("body") ?? "").trim();
    if (uploading) return;
    if (!acceptMessageSubmit({ body: body || pendingFile?.name || "", pending, locked: sending.current })) return;
    if (pendingFile) {
      formData.set("attachment_path", pendingFile.path);
      formData.set("attachment_name", pendingFile.name);
      formData.set("attachment_mime", pendingFile.mime);
    }
    formData.set("channel", channel);
    sending.current = true;
    if (bodyRef.current) bodyRef.current.value = "";
    setOptimistic((current) => [
      ...current,
      {
        id: `local-${Date.now()}`,
        body: body || pendingFile?.name || "",
        createdAt: new Date().toISOString(),
        authorId: "me",
        authorName: "Vous",
        mine: true,
        fileName: pendingFile?.name ?? null,
      },
    ]);
    setPendingFile(null);
    try {
      await formAction(formData);
    } finally {
      sending.current = false;
    }
  }

  async function attach(file: File) {
    const { validateUpload, safeFileName } = await import("@/lib/domain/uploads");
    const check = validateUpload(file, "document");
    if (!check.ok) {
      setFileError(check.error);
      return;
    }
    setFileError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const path = `${weddingId}/${data.user.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const uploaded = await supabase.storage.from("wedding-documents").upload(path, file, { contentType: file.type, upsert: false });
      if (uploaded.error) {
        setFileError("Le fichier n'a pas pu être téléversé. Réessayez.");
        return;
      }
      setPendingFile({ path, name: file.name.slice(0, 180), mime: file.type });
    } finally {
      setUploading(false);
    }
  }

  function onComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      !enterSendsMessage(
        {
          key: event.key,
          shiftKey: event.shiftKey,
          isComposing: event.nativeEvent.isComposing,
          keyCode: event.nativeEvent.keyCode,
          repeat: event.repeat,
        },
        { touchKeyboard: hasTouchKeyboard() },
      )
    ) {
      return;
    }
    event.preventDefault();
    if (uploading) return;
    if (!acceptMessageSubmit({ body: event.currentTarget.value, pending, locked: sending.current })) return;
    event.currentTarget.form?.requestSubmit();
  }

  if (variant === "mockup") {
    return (
      <>
        <section className="msgs" aria-label="Messages">
          {shown.length === 0 ? <p className="empty">Écrivez le premier message.</p> : null}
          {shown.map((message, index) => {
            const previous = shown[index - 1];
            const day = dayLabel(message.createdAt);
            const previousDay = previous ? dayLabel(previous.createdAt) : "";
            return (
              <div key={message.id}>
                {day !== previousDay ? <div className="day">{day}</div> : null}
                <article className={`msg${message.mine ? " mine" : ""}`}>
                  <div className="bubble">
                    {showAuthors && !message.mine && message.authorName ? <div className="author">{message.authorName}</div> : null}
                    {message.body}
                    {message.fileName ? (
                      message.fileUrl ? (
                        <a className="attachment" href={message.fileUrl}>
                          <strong>{message.fileName}</strong>
                        </a>
                      ) : (
                        <span className="attachment">
                          <strong>{message.fileName}</strong>
                        </span>
                      )
                    ) : null}
                  </div>
                  <div className="meta">{clockLabel(message.createdAt)}</div>
                </article>
              </div>
            );
          })}
          <div ref={bottom} />
        </section>
        <div className="bottom">
          {uploading ? <div className="pendingdoc">Téléversement en cours…</div> : null}
          {pendingFile ? (
            <div className="pendingdoc">
              <span>{pendingFile.name}</span>
              <button type="button" aria-label="Retirer la pièce jointe" onClick={() => setPendingFile(null)}>
                ×
              </button>
            </div>
          ) : null}
          <form className="composer" action={submit}>
            <input
              ref={fileRef}
              type="file"
              hidden
              accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void attach(file);
                event.target.value = "";
              }}
            />
            {menuHref ? (
              <Link className="icon composermenu" href={menuHref} aria-label="Options de la conversation">
                <span className="dots">···</span>
              </Link>
            ) : null}
            <button type="button" className="plus" aria-label="Plus d’actions">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <div className="entry">
              <label className="sr-only" htmlFor="chat-body">
                Message
              </label>
              <textarea
                id="chat-body"
                ref={bodyRef}
                name="body"
                rows={1}
                required={!pendingFile}
                placeholder={placeholder}
                disabled={pending}
                onKeyDown={onComposerKey}
              />
              <button type="button" className="icon" aria-label="Joindre un fichier" onClick={() => fileRef.current?.click()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21 12.5 12.5 21a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8" />
                </svg>
              </button>
              <button type="submit" className="icon send" aria-label="Envoyer" disabled={pending || uploading}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" />
                </svg>
              </button>
            </div>
          </form>
          {fileError || state.error ? <p className="small">{fileError || state.error}</p> : null}
        </div>
      </>
    );
  }

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 pb-28 md:pb-4">
        {shown.length === 0 ? <p className="text-base text-ink">Écrivez le premier message.</p> : null}
        {shown.map((message, index) => {
          const previous = shown[index - 1];
          const seriesStart = !previous || previous.authorId !== message.authorId;
          const photo = avatars[message.authorId] ?? null;
          return (
            <article key={message.id} className={`flex max-w-[85%] items-end gap-2 ${message.mine ? "ml-auto" : "mr-auto"}`}>
              {message.mine ? null : seriesStart ? (
                photo ? (
                  <img src={photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-medium text-ink">
                    {initials(message.authorName)}
                  </span>
                )
              ) : (
                <span className="h-10 w-10 shrink-0" aria-hidden />
              )}
              <div>
                <div
                  className={
                    message.mine
                      ? "rounded-[24px] bg-accent px-4 py-3 text-white backdrop-blur-md"
                      : "rounded-[24px] border border-white/70 bg-white/75 px-4 py-3 text-ink shadow-[var(--vow-shadow)] backdrop-blur-md"
                  }
                >
                  {!message.mine && seriesStart ? <p className="mb-1 text-sm font-medium text-ink">{message.authorName}</p> : null}
                  <p className="whitespace-pre-wrap text-base leading-7">{message.body}</p>
                </div>
                <p className={`mt-1 text-xs text-ink ${message.mine ? "text-right" : ""}`}>{formatDateTime(message.createdAt)}</p>
              </div>
            </article>
          );
        })}
        <div ref={bottom} />
      </div>
      <form
        action={submit}
        className="fixed inset-x-3 z-30 flex items-center gap-2 rounded-full border border-white/70 bg-white/65 p-1.5 shadow-[var(--vow-shadow)] backdrop-blur-md bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:static md:z-10 md:mx-3 md:mb-3"
      >
        <label className="sr-only" htmlFor="chat-body">Message</label>
        <textarea
          id="chat-body"
          ref={bodyRef}
          name="body"
          rows={1}
          required
          placeholder="Écrire un message…"
          disabled={pending}
          className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-4 py-2 text-base text-ink outline-none disabled:opacity-60"
          onKeyDown={onComposerKey}
        />
        <button
          type="submit"
          aria-label="Envoyer"
          disabled={pending || uploading}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-ink disabled:opacity-50"
        >
          <Send className="h-5 w-5" aria-hidden />
        </button>
      </form>
      {uploading ? <p className="px-4 pb-2 text-sm text-muted">Téléversement en cours…</p> : null}
      {fileError || state.error ? <div className="px-4 pb-3"><Alert>{fileError || state.error}</Alert></div> : null}
    </div>
  );
}

function dayLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  if (day === today) return "Aujourd’hui";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(yesterday);
  if (day === yesterdayKey) return "Hier";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" }).format(date);
}

function clockLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(date);
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "V";
}
