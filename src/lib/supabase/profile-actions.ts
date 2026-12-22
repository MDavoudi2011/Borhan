import type { User } from "@supabase/supabase-js";
import { mapSupabaseAuthError } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/client";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const AVATAR_BUCKET_SEGMENT = "/storage/v1/object/public/avatars/";

export function hasEmailPasswordIdentity(user: User): boolean {
  if (user.identities?.some((identity) => identity.provider === "email")) {
    return true;
  }
  const providers = user.app_metadata?.providers;
  if (Array.isArray(providers) && providers.includes("email")) {
    return true;
  }
  return user.app_metadata?.provider === "email";
}

export function formatPersianJoinDate(isoDate: string | undefined): string | null {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } catch {
    return null;
  }
}

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    return "فقط تصاویر با فرمت JPG، PNG، WebP یا GIF مجاز هستند.";
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "حجم تصویر نباید بیشتر از ۲ مگابایت باشد.";
  }
  return null;
}

function extractOwnedStoragePath(
  url: string | null | undefined,
  userId: string
): string | null {
  if (!url) return null;
  const idx = url.indexOf(AVATAR_BUCKET_SEGMENT);
  if (idx === -1) return null;
  const path = decodeURIComponent(
    url.slice(idx + AVATAR_BUCKET_SEGMENT.length).split("?")[0]
  );
  return path.startsWith(`${userId}/`) ? path : null;
}

function resolveFileExtension(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  if (file.type === "image/gif") return "gif";
  return "jpg";
}

export interface SaveProfileOutcome {
  readonly error: string | null;
  readonly displayName: string;
  readonly avatarUrl: string | null;
}

export interface SaveProfileParams {
  userId: string;
  displayName: string;
  currentAvatarUrl: string | null;
  newAvatarFile: File | null;
  removeAvatar: boolean;
}

type Client = ReturnType<typeof createClient>;

export interface UploadedAvatar {
  readonly path: string;
  readonly url: string;
}

export async function uploadAvatarFile(
  supabase: Client,
  userId: string,
  file: File
): Promise<{ uploaded: UploadedAvatar | null; error: string | null }> {
  const ext = resolveFileExtension(file);
  const storagePath = `${userId}/avatar-${Date.now()}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(storagePath, file, {
      cacheControl: "3600",
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    return {
      uploaded: null,
      error: "بارگذاری تصویر انجام نشد. لطفاً دوباره تلاش کنید.",
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(storagePath);
  return { uploaded: { path: storagePath, url: publicUrl }, error: null };
}

export async function removeAvatarObject(
  supabase: Client,
  path: string | null
): Promise<void> {
  if (!path) return;
  try {
    await supabase.storage.from("avatars").remove([path]);
  } catch {
    // Best-effort cleanup; callers surface the original failure.
  }
}

export async function performProfileSave(
  supabase: Client,
  params: SaveProfileParams
): Promise<SaveProfileOutcome> {
  const trimmedName = params.displayName.trim().slice(0, 60);
  let nextAvatarUrl = params.removeAvatar ? null : params.currentAvatarUrl;
  let uploadedPath: string | null = null;

  if (params.newAvatarFile) {
    const fileError = validateAvatarFile(params.newAvatarFile);
    if (fileError) {
      return {
        error: fileError,
        displayName: trimmedName,
        avatarUrl: params.currentAvatarUrl,
      };
    }

    const { uploaded, error: uploadError } = await uploadAvatarFile(
      supabase,
      params.userId,
      params.newAvatarFile
    );
    if (uploadError || !uploaded) {
      return {
        error: uploadError ?? "بارگذاری تصویر انجام نشد. لطفاً دوباره تلاش کنید.",
        displayName: trimmedName,
        avatarUrl: params.currentAvatarUrl,
      };
    }
    uploadedPath = uploaded.path;
    nextAvatarUrl = uploaded.url;
  }

  try {
    const { data: previousProfile } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", params.userId)
      .maybeSingle();

    const profileRes = await supabase.from("profiles").upsert(
      {
        id: params.userId,
        display_name: trimmedName,
        avatar_url: nextAvatarUrl,
      },
      { onConflict: "id" }
    );

    if (profileRes.error) {
      await removeAvatarObject(supabase, uploadedPath);
      return {
        error: "ذخیرهٔ تغییرات پروفایل انجام نشد. لطفاً دوباره تلاش کنید.",
        displayName: trimmedName,
        avatarUrl: params.currentAvatarUrl,
      };
    }

    const authRes = await supabase.auth.updateUser({
      data: { full_name: trimmedName },
    });

    if (authRes.error) {
      const previous = previousProfile as {
        display_name?: string | null;
        avatar_url?: string | null;
      } | null;
      const rollback = await supabase.from("profiles").upsert(
        {
          id: params.userId,
          display_name: previous?.display_name ?? trimmedName,
          avatar_url: previous?.avatar_url ?? params.currentAvatarUrl,
        },
        { onConflict: "id" }
      );
      if (!rollback.error) {
        await removeAvatarObject(supabase, uploadedPath);
        return {
          error: mapSupabaseAuthError(authRes.error.message).message,
          displayName: trimmedName,
          avatarUrl: params.currentAvatarUrl,
        };
      }
      return {
        error: mapSupabaseAuthError(authRes.error.message).message,
        displayName: trimmedName,
        avatarUrl: nextAvatarUrl,
      };
    }

    // Best-effort cleanup of previous storage object when replaced or removed.
    if (params.newAvatarFile || params.removeAvatar) {
      const oldPath = extractOwnedStoragePath(
        params.currentAvatarUrl,
        params.userId
      );
      await removeAvatarObject(supabase, oldPath);
    }

    return { error: null, displayName: trimmedName, avatarUrl: nextAvatarUrl };
  } catch {
    await removeAvatarObject(supabase, uploadedPath);
    return {
      error: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
      displayName: trimmedName,
      avatarUrl: params.currentAvatarUrl,
    };
  }
}

export async function saveProfileChanges(
  params: SaveProfileParams
): Promise<SaveProfileOutcome> {
  try {
    return await performProfileSave(createClient(), params);
  } catch {
    return {
      error: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
      displayName: params.displayName.trim().slice(0, 60),
      avatarUrl: params.currentAvatarUrl,
    };
  }
}

export async function updateAccountPassword(
  newPassword: string
): Promise<string | null> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return error ? mapSupabaseAuthError(error.message).message : null;
  } catch {
    return mapSupabaseAuthError(null).message;
  }
}
