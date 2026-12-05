"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserAction } from "@/lib/auth";
import { optionalFile, saveImage, UploadError } from "@/lib/storage";
import { fieldErrors, profileSchema } from "@/lib/validation";
import { logger } from "@/lib/logger";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUserAction();
  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? undefined,
    bio: formData.get("bio") ?? undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  let avatarUrl: string | undefined;
  const avatar = optionalFile(formData.get("avatar"));
  if (avatar) {
    try {
      avatarUrl = await saveImage(avatar, "avatars");
    } catch (e) {
      if (e instanceof UploadError) return { fieldErrors: { avatar: [e.message] } };
      throw e;
    }
  }
  const removeAvatar = formData.get("removeAvatar") === "on";

  await db.user.update({
    where: { id: user.id },
    data: {
      displayName: parsed.data.displayName || null,
      bio: parsed.data.bio || null,
      ...(avatarUrl ? { avatarUrl } : removeAvatar ? { avatarUrl: null } : {}),
    },
  });
  logger.info("profile_updated", { userId: user.id });
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}
