import type { z } from "zod";

/** What every form action returns. `errors` is keyed by field name. */
export type ActionResult = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

export type FormAction = (formData: FormData) => Promise<ActionResult>;

/** Fields listed in `arrays` are checkbox groups. */
export const fields = (formData: FormData, arrays: string[] = []) => ({
  ...Object.fromEntries(formData),
  ...Object.fromEntries(arrays.map((name) => [name, formData.getAll(name)])),
});

export const invalid = (error: z.ZodError): ActionResult => ({
  message: "Check the highlighted fields.",
  errors: error.flatten().fieldErrors as Record<string, string[]>,
});

export function failed(error: unknown): ActionResult {
  console.error(error);
  return { message: "That didn't save. Your entries are still here, so try again." };
}

export const NOT_FOUND: ActionResult = { message: "This item no longer exists. Refresh the page." };
