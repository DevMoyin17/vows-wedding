"use server";

import { z } from "zod";
import { after } from "next/server";
import { sendReplyAlert } from "@/lib/mail/notify";
import { guestApi } from "@/lib/supabase/server";
import {
  RSVP_ERROR_CODES,
  type PersonalReplyInput,
  type RsvpErrorCode,
  type RsvpResult,
  type SavedReply,
  type SharedReplyInput,
} from "@/features/guest/lib/rsvp";

/*
 * RSVP server actions. Inputs arrive from the browser, so they are validated
 * again here; the database guest API then enforces every business rule
 * (seat limits, deadline, one reply per guest / phone) and is the authority.
 */

const slug = z
  .string()
  .trim()
  .min(3)
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const choice = z.enum(["accepts", "declines"]);
const count = z.number().int().min(0).max(20);
const note = z.string().max(1000).nullable();

const personalSchema = z.object({
  slug,
  token: z.string().trim().min(6).max(64),
  choice,
  count,
  note,
});

const sharedSchema = z.object({
  slug,
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(1).max(40),
  choice,
  count,
  note,
});

const replySchema = z.object({
  name: z.string(),
  choice,
  attendingCount: z.number(),
  note: z.string().nullable(),
  updatedAt: z.string(),
});

/** Turn a client-side validation failure into the closest database error code. */
function inputError(issues: z.core.$ZodIssue[]): RsvpErrorCode {
  const field = issues[0]?.path[0];
  switch (field) {
    case "name":
      return "name_required";
    case "phone":
      return "invalid_phone";
    case "choice":
      return "invalid_choice";
    case "count":
      return "invalid_count";
    case "note":
      return "note_too_long";
    case "token":
      return "guest_not_found";
    default:
      return "invitation_not_found";
  }
}

function toResult(data: unknown, error: { message: string } | null): RsvpResult {
  if (error) {
    const code = RSVP_ERROR_CODES.find((c) => c === error.message);
    if (!code) console.error("RSVP RPC failed:", error.message);
    return { ok: false, error: code ?? "network" };
  }
  const reply = replySchema.safeParse(data);
  if (!reply.success) {
    console.error("RSVP RPC returned an unexpected shape:", reply.error.issues);
    return { ok: false, error: "network" };
  }
  const saved: SavedReply = reply.data;
  return { ok: true, reply: saved };
}

export async function submitPersonalReply(input: PersonalReplyInput): Promise<RsvpResult> {
  const parsed = personalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: inputError(parsed.error.issues) };
  const v = parsed.data;
  try {
    const { data, error } = await guestApi().rpc("submit_rsvp_personal", {
      p_slug: v.slug,
      p_token: v.token,
      p_choice: v.choice,
      p_count: v.count,
      p_note: v.note?.trim() || undefined,
    });
    const result = toResult(data, error);
    if (result.ok) after(() => sendReplyAlert(v.slug, result.reply));
    return result;
  } catch (err) {
    console.error("submitPersonalReply failed:", err);
    return { ok: false, error: "network" };
  }
}

export async function submitSharedReply(input: SharedReplyInput): Promise<RsvpResult> {
  const parsed = sharedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: inputError(parsed.error.issues) };
  const v = parsed.data;
  try {
    const { data, error } = await guestApi().rpc("submit_rsvp_shared", {
      p_slug: v.slug,
      p_name: v.name,
      p_phone: v.phone,
      p_choice: v.choice,
      p_count: v.count,
      p_note: v.note?.trim() || undefined,
    });
    const result = toResult(data, error);
    if (result.ok) after(() => sendReplyAlert(v.slug, result.reply));
    return result;
  } catch (err) {
    console.error("submitSharedReply failed:", err);
    return { ok: false, error: "network" };
  }
}
