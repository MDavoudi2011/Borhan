import { createClient } from "@/lib/supabase/client";
import {
  removeAvatarObject,
  uploadAvatarFile,
  validateAvatarFile,
} from "@/lib/supabase/profile-actions";

export interface CompleteOnboardingOutcome {
  readonly error: string | null;
  readonly displayName: string;
  readonly avatarUrl: string | null;
}

export interface SubmitOnboardingParams {
  userId: string;
  displayName: string;
  existingAvatarUrl: string | null;
  newAvatarFile: File | null;
  skillLevel: number;
  placementLessonSlug: string | null;
}

type Client = ReturnType<typeof createClient>;

export async function performOnboardingSubmit(
  supabase: Client,
  params: SubmitOnboardingParams
): Promise<CompleteOnboardingOutcome> {
  const trimmedName = params.displayName.trim().slice(0, 60);
  if (trimmedName.length < 2) {
    return {
      error: "نام نمایشی باید حداقل ۲ کاراکتر باشد.",
      displayName: trimmedName,
      avatarUrl: params.existingAvatarUrl,
    };
  }

  let uploadedAvatarPath: string | null = null;
  let uploadedAvatarUrl: string | null = null;

  try {
    if (params.newAvatarFile) {
      const fileError = validateAvatarFile(params.newAvatarFile);
      if (fileError) {
        return {
          error: fileError,
          displayName: trimmedName,
          avatarUrl: params.existingAvatarUrl,
        };
      }

      const { uploaded, error: uploadError } = await uploadAvatarFile(
        supabase,
        params.userId,
        params.newAvatarFile
      );
      if (uploadError || !uploaded) {
        return {
          error:
            uploadError ?? "بارگذاری تصویر انجام نشد. لطفاً دوباره تلاش کنید.",
          displayName: trimmedName,
          avatarUrl: params.existingAvatarUrl,
        };
      }
      uploadedAvatarPath = uploaded.path;
      uploadedAvatarUrl = uploaded.url;
    }

    const { error: rpcError } = await supabase.rpc("complete_onboarding", {
      p_display_name: trimmedName,
      p_avatar_url: uploadedAvatarUrl,
      p_skill_level: params.skillLevel,
      p_placement_lesson_slug: params.placementLessonSlug,
    });

    if (rpcError) {
      await removeAvatarObject(supabase, uploadedAvatarPath);
      return {
        error: "ثبت اطلاعات اولیه انجام نشد. لطفاً دوباره تلاش کنید.",
        displayName: trimmedName,
        avatarUrl: params.existingAvatarUrl,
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
    await removeAvatarObject(supabase, uploadedAvatarPath);
    return {
      error: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
      displayName: trimmedName,
      avatarUrl: params.existingAvatarUrl,
    };
  }
}

export async function submitOnboardingProfile(
  params: SubmitOnboardingParams
): Promise<CompleteOnboardingOutcome> {
  try {
    return await performOnboardingSubmit(createClient(), params);
  } catch {
    return {
      error: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
      displayName: params.displayName.trim().slice(0, 60),
      avatarUrl: params.existingAvatarUrl,
    };
  }
}

