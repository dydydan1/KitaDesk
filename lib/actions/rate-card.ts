"use server";

import { revalidatePath } from "next/cache";
import { PLATFORMS } from "../domain";
import { rateCardSchema, serviceSchema, socialAccountSchema } from "../schemas";
import { requireUser } from "../supabase";
import { failed, fields, invalid, NOT_FOUND, type ActionResult } from "./result";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const saved = (message: string): ActionResult => {
  revalidatePath("/rate-card");
  return { ok: true, message };
};

export async function saveRateCard(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const parsed = rateCardSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);

  const social_accounts = [];
  for (const platform of Object.keys(PLATFORMS)) {
    const account = socialAccountSchema.safeParse({
      platform,
      handle: formData.get(`${platform}_handle`),
      followers: formData.get(`${platform}_followers`),
    });
    if (!account.success) {
      const errors = account.error.flatten().fieldErrors;
      return {
        message: "Check the highlighted fields.",
        errors: { [`${platform}_handle`]: errors.handle, [`${platform}_followers`]: errors.followers },
      };
    }
    if (account.data.handle) social_accounts.push(account.data);
  }

  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, social_accounts })
    .eq("user_id", userId);
  if (error?.code === "23505") return { errors: { rate_card_slug: ["That link is taken. Try another one."] } };
  if (error) return failed(error);
  return saved("Rate card saved.");
}

export async function uploadPhoto(formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const photo = formData.get("photo");
  if (!(photo instanceof File) || !photo.size) return { errors: { photo: ["Choose a photo first"] } };
  if (!PHOTO_TYPES.includes(photo.type) || photo.size > 2 * 1024 * 1024)
    return { errors: { photo: ["Use a JPG, PNG or WebP under 2 MB"] } };
  const path = `${userId}/photo`;
  const bucket = supabase.storage.from("avatars");
  const { error } = await bucket.upload(path, photo, { upsert: true, contentType: photo.type });
  if (error) return failed(error);
  // The file keeps one address, so the version makes browsers fetch the new photo.
  const photo_url = `${bucket.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  const { error: profileError } = await supabase.from("profiles").update({ photo_url }).eq("user_id", userId);
  if (profileError) return failed(profileError);
  return saved("Photo saved.");
}

export async function removePhoto(): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.storage.from("avatars").remove([`${userId}/photo`]);
  if (error) return failed(error);
  const { error: profileError } = await supabase.from("profiles").update({ photo_url: null }).eq("user_id", userId);
  if (profileError) return failed(profileError);
  return saved("Photo removed.");
}

export async function setPublished(published: boolean): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase
    .from("profiles")
    .update({ rate_card_is_published: published })
    .eq("user_id", userId)
    .select("user_id");
  // 23514: the database refuses to publish a card without a link name.
  if (error?.code === "23514") return { message: "Save your rate card with a link name before publishing." };
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  return saved(published ? "Published." : "Unpublished.");
}

export async function saveService(id: string | null, formData: FormData): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const parsed = serviceSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = id
    ? await supabase.from("rate_card_services").update(parsed.data).eq("id", id).eq("user_id", userId).select("id")
    : await supabase.from("rate_card_services").insert(parsed.data).select("id");
  if (error) return failed(error);
  if (!data.length) return NOT_FOUND;
  return saved(id ? "Service saved." : "Service added.");
}

export async function deleteService(id: string): Promise<ActionResult> {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("rate_card_services").delete().eq("id", id).eq("user_id", userId);
  if (error) return failed(error);
  return saved("Service deleted.");
}
