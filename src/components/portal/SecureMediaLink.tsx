import type { ReactNode, MouseEvent } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import {
  mediaObjectPath,
  PRIVATE_MEDIA_URL_TTL_SECONDS,
  safeExternalFileUrl,
} from "@/lib/storage-links";
import { toast } from "sonner";

interface SecureMediaLinkProps {
  value: string | null | undefined;
  children: ReactNode;
  className?: string;
}

export function SecureMediaLink({ value, children, className }: SecureMediaLinkProps) {
  const path = mediaObjectPath(value);
  const externalUrl = path ? null : safeExternalFileUrl(value);

  async function openPrivateFile(event: MouseEvent<HTMLAnchorElement>) {
    if (!path) {
      if (!externalUrl) event.preventDefault();
      return;
    }

    event.preventDefault();
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;

    try {
      const { data, error } = await supabase.storage
        .from("media")
        .createSignedUrl(path, PRIVATE_MEDIA_URL_TTL_SECONDS);
      if (error || !data?.signedUrl) throw error ?? new Error("Could not prepare this file.");
      if (popup) popup.location.replace(data.signedUrl);
      else window.location.assign(data.signedUrl);
    } catch {
      popup?.close();
      toast.error("This file is unavailable or your access has expired.");
    }
  }

  return (
    <a
      href={path ? "#" : externalUrl ?? undefined}
      target={externalUrl ? "_blank" : undefined}
      rel={externalUrl ? "noopener noreferrer" : undefined}
      aria-disabled={!path && !externalUrl}
      className={className}
      onClick={openPrivateFile}
    >
      {children}
    </a>
  );
}