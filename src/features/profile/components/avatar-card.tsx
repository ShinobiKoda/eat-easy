"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { removeAvatar, uploadAvatar } from "../actions";
import { compressAvatar } from "../compress-avatar";

type Props = {
  fullName: string | null;
  email: string;
  avatarUrl: string | null;
};

export function AvatarCard({ fullName, email, avatarUrl }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayName = fullName?.trim() || email.split("@")[0];
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const shownUrl = previewUrl ?? (failedUrl === avatarUrl ? null : avatarUrl);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(undefined);
    setSuccess(undefined);

    let compressed: File;
    try {
      compressed = await compressAvatar(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read that photo.");
      return;
    }

    const objectUrl = URL.createObjectURL(compressed);
    setPreviewUrl(objectUrl);
    setFailedUrl(null);

    const formData = new FormData();
    formData.set("avatar", compressed);

    startTransition(async () => {
      const res = await uploadAvatar(formData);
      setPreviewUrl(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSuccess("Profile photo updated");
    });
  }

  function handleRemove() {
    setError(undefined);
    setSuccess(undefined);
    startTransition(async () => {
      const res = await removeAvatar();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPreviewUrl(null);
      setSuccess("Profile photo removed");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-5">
        <div className="grid size-22 shrink-0 place-items-center overflow-hidden rounded-2xl bg-linear-to-br from-plum-300 to-plum-500 font-display text-2xl font-bold text-white shadow-sm ring-1 ring-line">
          {shownUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatars come from arbitrary OAuth hosts or blob previews
            <img
              src={shownUrl}
              alt={displayName}
              className="size-full object-cover"
              referrerPolicy="no-referrer"
              onError={() => setFailedUrl(shownUrl)}
            />
          ) : (
            initials
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div>
            <p className="truncate font-display text-lg font-bold text-fg">{displayName}</p>
            <p className="truncate text-sm text-fg-subtle">{email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={pending}
              className="sr-only"
              aria-label="Choose profile photo"
            />
            <Button
              type="button"
              variant="secondary"
              pending={pending}
              onClick={() => inputRef.current?.click()}
              className="h-10 px-4 text-sm"
            >
              {avatarUrl ? "Change photo" : "Upload photo"}
            </Button>
            {avatarUrl && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={handleRemove}
                className="h-10 px-3 text-sm text-fg-muted hover:text-red-600"
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-fg-subtle">JPEG, PNG or WebP · automatically optimized</p>
        </div>
      </div>

      <FormMessage>{error}</FormMessage>
      <FormMessage tone="success">{success}</FormMessage>
    </div>
  );
}

