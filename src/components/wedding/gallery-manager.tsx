"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileDrop } from "@/components/ui/file-drop";
import { Field, TextInput } from "@/components/ui/field";
import { FrenchDateInput } from "@/components/ui/french-date";
import { frenchDateToIso } from "@/lib/domain/french-date";
import { safeFileName, validateUpload } from "@/lib/domain/uploads";
import { createClient } from "@/lib/supabase/client";

export function GalleryManager({
  weddingId,
  userId,
  vendorId,
}: {
  weddingId: string;
  userId: string;
  vendorId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<number | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    const expiryRaw = String(data.get("expires_on") ?? "").trim();
    const expiry = expiryRaw ? frenchDateToIso(expiryRaw) : "";
    if (expiryRaw && !expiry) {
      setError("Indiquez l'expiration au format jj/mm/aaaa.");
      return;
    }
    if (title.length < 2) {
      setError("Donnez un titre à la livraison.");
      return;
    }
    if (files.length === 0) {
      setError("Choisissez au moins un fichier.");
      return;
    }
    for (const file of files) {
      const check = validateUpload(file, "delivery");
      if (!check.ok) {
        setError(check.error);
        return;
      }
    }
    setPending(true);
    setProgress(8);
    setError(null);
    const supabase = createClient();
    const uploadedPaths: string[] = [];
    const delivery = await supabase
      .from("deliveries")
      .insert({
        wedding_id: weddingId,
        vendor_id: vendorId,
        title,
        expires_at: expiry ? `${expiry}T23:59:59.000Z` : null,
      })
      .select("id")
      .single();
    if (delivery.error || !delivery.data) {
      setPending(false);
      setError(delivery.error ? delivery.error.message : "La livraison n'a pas pu être créée.");
      return;
    }

    for (const [index, file] of files.entries()) {
      const path = `${weddingId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
      const uploaded = await supabase.storage.from("wedding-gallery").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (uploaded.error) {
        await supabase.from("deliveries").delete().eq("id", delivery.data.id);
        if (uploadedPaths.length > 0) await supabase.storage.from("wedding-gallery").remove(uploadedPaths);
        setPending(false);
        setError(uploaded.error.message);
        return;
      }
      uploadedPaths.push(path);
      const inserted = await supabase.from("delivery_files").insert({
        delivery_id: delivery.data.id,
        storage_path: path,
        file_name: file.name.slice(0, 180),
        mime_type: file.type || "application/octet-stream",
        size_bytes: file.size,
      });
      if (inserted.error) {
        await supabase.from("deliveries").delete().eq("id", delivery.data.id);
        await supabase.storage.from("wedding-gallery").remove(uploadedPaths);
        setPending(false);
        setError(inserted.error.message);
        return;
      }
      setProgress(Math.round(((index + 1) / files.length) * 100));
    }

    form.reset();
    setFiles([]);
    setProgress(100);
    setPending(false);
    router.refresh();
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold">Publier le travail terminé</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        Les originaux sont publiés tels quels, en haute définition, dans la limite de 50 Mo par fichier. Les mariés les retrouvent dans leur espace et les téléchargent en un clic.
      </p>
      <form onSubmit={onSubmit} className="mt-3 grid gap-3">
        <Field label="Titre">
          <TextInput name="title" required placeholder="Photos finales" />
        </Field>
        <Field label="Disponible jusqu'au">
          <FrenchDateInput name="expires_on" />
        </Field>
        <FileDrop
          accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4,video/quicktime,video/webm"
          multiple
          disabled={pending}
          hint="Photos, films ou PDF · 50 Mo maximum par fichier. Les originaux sont conservés."
          names={files.map((file) => file.name)}
          progress={progress}
          onFiles={(next) => setFiles(next)}
        />
        {error ? <Alert>{error}</Alert> : null}
        <Button type="submit" disabled={pending}>{pending ? "Publication…" : "Publier aux mariés"}</Button>
      </form>
    </Card>
  );
}
