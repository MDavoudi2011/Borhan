import { createClient } from "@/lib/supabase/client";
import { validateAvatarFile } from "@/lib/supabase/profile-actions";

function resolveFileExtension(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  if (file.type === "image/gif") return "gif";
  return "jpg";
}

export interface CompleteOnboardingOutcome {
  readonly error: string | null;
  readonly displayName: string;
  readonly avatarUrl: string | null;
}

export async function submitOnboardingProfile(params: {
  userId: string;
  displayName: string;
  existingAvatarUrl: string | null;
  newAvatarFile: File | null;
  skillLevel: number;
  placementLessonSlug: string | null;
}): Promise<CompleteOnboardingOutcome> {
  const trimmedName = params.displayName.trim().slice(0, 60);
  if (trimmedName.length < 2) {
    return {
      error: "نام نمایشی باید حداقل ۲ کاراکتر باشد.",
      displayName: trimmedName,
      avatarUrl: params.existingAvatarUrl,
    };
  }

  let uploadedAvatarUrl: string | null = null;

  try {
    const supabase = createClient();

    if (params.newAvatarFile) {
      const fileError = validateAvatarFile(params.newAvatarFile);
      if (fileError) {
        return {
          error: fileError,
          displayName: trimmedName,
          avatarUrl: params.existingAvatarUrl,
        };
      }

      const ext = resolveFileExtension(params.newAvatarFile);
      const storagePath = `${params.userId}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(storagePath, params.newAvatarFile, {
          cacheControl: "3600",
          upsert: true,
          contentType: params.newAvatarFile.type,
        });

      if (uploadError) {
        return {
          error: "بارگذاری تصویر انجام نشد. لطفاً دوباره تلاش کنید.",
          displayName: trimmedName,
          avatarUrl: params.existingAvatarUrl,
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(storagePath);
      uploadedAvatarUrl = publicUrl;
    }

    const { error: rpcError } = await supabase.rpc("complete_onboarding", {
      p_display_name: trimmedName,
      p_avatar_url: uploadedAvatarUrl,
      p_skill_level: params.skillLevel,
      p_placement_lesson_slug: params.placementLessonSlug,
    });

    if (rpcError) {
      return {
        error: "ثبت اطلاعات اولیه انجام نشد. لطفاً دوباره تلاش کنید.",
        displayName: trimmedName,
        avatarUrl: uploadedAvatarUrl ?? params.existingAvatarUrl,
      };
    }

    await supabase.auth.updateUser({
      data: { full_name: trimmedName },
    });

    return {
      error: null,
      displayName: trimmedName,
      avatarUrl: uploadedAvatarUrl ?? params.existingAvatarUrl,
    };
  } catch {
    return {
      error: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
      displayName: trimmedName,
      avatarUrl: uploadedAvatarUrl ?? params.existingAvatarUrl,
    };
  }
}

