"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearSession,
  getCurrentOwner,
  openSession,
  ownerPasswordConfigured,
  ownerStoryManagerId,
  setOwnerPassword,
  verifyOwnerPassword,
} from "@/lib/auth";
import { parseProfileDocx } from "@/lib/docx-import";
import { sql } from "@/lib/db";
import { sampleStory } from "@/lib/sample-story";
import {
  createManagerAccount,
  ownerResetManagerPassword,
  setManagerDisabled,
} from "@/lib/manager-accounts";
import { insertStory, parseManagerStoryForm, parseStoryForm, updateStory } from "@/lib/stories";
import { MAX_PHOTOS, photoFromSrc } from "@/lib/types";

export type FormState = { error?: string; saved?: boolean } | null;

export type ImportResult = {
  error?: string;
  imported?: { id: string; name: string; flags: string[] }[];
};

async function requireOwner() {
  const owner = await getCurrentOwner();
  if (!owner) redirect("/");
  return owner;
}

export async function setupOwnerPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await ownerPasswordConfigured()) {
    return { error: "A password is already set. Sign in." };
  }
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (password !== confirm) return { error: "Those passwords do not match." };
  try {
    await setOwnerPassword(password);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save the password." };
  }
  await openSession();
  redirect("/desk");
}

export async function ownerLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await ownerPasswordConfigured())) {
    return { error: "No password yet. Set one on the opening screen." };
  }
  const password = String(formData.get("password") ?? "");
  const matches = await verifyOwnerPassword(password);
  if (!matches) return { error: "That password is not correct." };
  await openSession();
  redirect("/desk");
}

export async function logout(): Promise<void> {
  await clearSession();
  redirect("/");
}

export async function saveManagerStory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner();
  const managerId = await ownerStoryManagerId();
  const parsed = parseManagerStoryForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const existingId = String(formData.get("id") ?? "");
  const opts = { managerSubmitted: parsed.managerSubmitted };

  if (existingId) {
    const saved = await updateStory(existingId, managerId, parsed.input, opts);
    if (!saved) return { error: "That card is no longer in the workspace." };
    revalidatePath("/desk");
    revalidatePath(`/desk/manager/${existingId}`);
    revalidatePath(`/desk/manager/${existingId}/card`);
    redirect(`/desk/manager/${existingId}`);
  }

  const id = await insertStory(managerId, parsed.input, opts);
  revalidatePath("/desk");
  redirect(`/desk/manager/${id}`);
}

export async function saveStory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireOwner();
  const managerId = await ownerStoryManagerId();
  const parsed = parseStoryForm(formData);
  if ("error" in parsed) return parsed;
  const existingId = String(formData.get("id") ?? "");
  if (existingId) {
    const saved = await updateStory(existingId, managerId, {
      ...parsed.input,
      importFlags: [],
    });
    if (!saved) return { error: "That card is no longer in the workspace." };
    revalidatePath("/desk");
    revalidatePath(`/desk/${existingId}`);
    revalidatePath(`/desk/${existingId}/card`);
    redirect(`/desk/${existingId}/card`);
  }
  const id = await insertStory(managerId, { ...parsed.input, importFlags: [] });
  revalidatePath("/desk");
  redirect(`/desk/${id}/card`);
}

export async function deleteStory(formData: FormData): Promise<void> {
  await requireOwner();
  const managerId = await ownerStoryManagerId();
  const id = String(formData.get("id") ?? "");
  await sql("delete from stories where id = $1 and manager_id = $2", [id, managerId]);
  revalidatePath("/desk");
  redirect("/desk");
}

export async function copySample(): Promise<void> {
  const managerId = await ownerStoryManagerId();
  await requireOwner();
  const id = await insertStory(managerId, {
    name: sampleStory.name,
    role: sampleStory.role,
    propertyName: sampleStory.propertyName,
    locationLabel: sampleStory.locationLabel,
    placeId: sampleStory.placeId,
    sinceLabel: sampleStory.sinceLabel,
    pronoun: sampleStory.pronoun,
    quote: sampleStory.quote,
    narrative: sampleStory.narrative,
    photos: [],
    events: sampleStory.events.map((event) => ({ ...event, id: crypto.randomUUID() })),
    importFlags: [],
    narrativeIsDraft: false,
  });
  revalidatePath("/desk");
  redirect(`/desk/${id}`);
}

export async function importProfiles(_prev: ImportResult | null, formData: FormData): Promise<ImportResult> {
  await requireOwner();
  const managerId = await ownerStoryManagerId();
  const docxFiles = formData.getAll("docx").filter((f): f is File => f instanceof File && f.size > 0);
  if (docxFiles.length === 0) {
    return { error: "Add at least one .docx profile file." };
  }
  const looseImages = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  const imported: { id: string; name: string; flags: string[] }[] = [];

  for (const file of docxFiles) {
    if (!file.name.toLowerCase().endsWith(".docx")) {
      return { error: `${file.name} is not a .docx file.` };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseProfileDocx(buffer, file.name);

    if (parsed.photos.length === 0 && looseImages.length > 0) {
      for (const image of looseImages.slice(0, MAX_PHOTOS)) {
        const buf = Buffer.from(await image.arrayBuffer());
        const isPng = buf[0] === 0x89;
        const mime = isPng ? "image/png" : "image/jpeg";
        const url = `data:${mime};base64,${buf.toString("base64")}`;
        if (url.length < 1_400_000) parsed.photos.push(photoFromSrc(url));
      }
      if (parsed.photos.length > 0) {
        parsed.flags.push("Used loose image files uploaded with the batch.");
        parsed.importFlags = parsed.flags;
      }
    }

    const id = await insertStory(managerId, parsed);
    imported.push({ id, name: parsed.name, flags: parsed.flags });
  }

  revalidatePath("/desk");
  if (imported.length === 1) {
    redirect(`/desk/${imported[0].id}`);
  }
  return { imported };
}

export type ManagerAdminState =
  | FormState
  | {
      created?: { username: string; temporaryPassword: string; propertyName: string };
      reset?: { username: string; temporaryPassword: string; recoveryCodes: string[] };
    }
  | null;

export async function createSpaManager(_prev: ManagerAdminState, formData: FormData): Promise<ManagerAdminState> {
  await requireOwner();
  const username = String(formData.get("username") ?? "");
  const displayName = String(formData.get("displayName") ?? "");
  const propertyName = String(formData.get("propertyName") ?? "");
  const email = String(formData.get("email") ?? "");
  const temporaryPassword = String(formData.get("temporaryPassword") ?? "");
  try {
    const created = await createManagerAccount({
      username,
      displayName,
      propertyName,
      email: email || undefined,
      temporaryPassword,
    });
    revalidatePath("/desk/managers");
    return {
      created: {
        username: created.username,
        temporaryPassword: created.temporaryPassword,
        propertyName,
      },
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create that manager." };
  }
}

export async function toggleSpaManagerDisabled(formData: FormData): Promise<void> {
  await requireOwner();
  const id = String(formData.get("id") ?? "");
  const disabled = String(formData.get("disabled") ?? "") === "1";
  await setManagerDisabled(id, disabled);
  revalidatePath("/desk/managers");
}

export async function ownerResetSpaManager(_prev: ManagerAdminState, formData: FormData): Promise<ManagerAdminState> {
  await requireOwner();
  const id = String(formData.get("id") ?? "");
  const username = String(formData.get("username") ?? "");
  const temporaryPassword = String(formData.get("temporaryPassword") ?? "");
  try {
    const recoveryCodes = await ownerResetManagerPassword(id, temporaryPassword);
    revalidatePath("/desk/managers");
    return { reset: { username, temporaryPassword, recoveryCodes } };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not reset that manager." };
  }
}