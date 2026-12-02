"use server";

import { refresh } from "next/cache";
import { getEditableInvitation } from "@/lib/editor/load";
import { parseGuests } from "@/lib/guests/csv";
import { featuresFor } from "@/lib/invitation/packages";
import { sessionClient } from "@/lib/supabase/session";

export type GuestActionState = { error?: string; message?: string; problems?: string[] };

/** The couple's Luxe invitation, or why the guest list is not available. */
async function luxeInvitation(id: string) {
  const inv = await getEditableInvitation(id);
  if (!inv) return { error: "We couldn't find this invitation." } as const;
  if (!featuresFor(inv.package).personalLinks) {
    return { error: "The guest list comes with Luxe." } as const;
  }
  return { inv } as const;
}

function cleanText(value: FormDataEntryValue | null, max: number): string | null {
  const s = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  return s ? s.slice(0, max) : null;
}

export async function addGuest(
  id: string,
  _prev: GuestActionState,
  form: FormData,
): Promise<GuestActionState> {
  const found = await luxeInvitation(id);
  if ("error" in found) return { error: found.error };
  const name = cleanText(form.get("name"), 120);
  if (!name) return { error: "Add the guest's name." };
  const seats = Number(form.get("seats") || 1);
  if (!Number.isInteger(seats) || seats < 1 || seats > 20) {
    return { error: "Seats must be from 1 to 20." };
  }
  const supabase = await sessionClient();
  const { error } = await supabase.from("guests").insert({
    invitation_id: found.inv.id,
    name,
    phone: cleanText(form.get("phone"), 40),
    group_label: cleanText(form.get("group"), 60),
    seats_allowed: seats,
  });
  if (error) return { error: "We couldn't add this guest. Please try again." };
  refresh();
  return { message: `${name} added.` };
}

export async function importGuests(
  id: string,
  _prev: GuestActionState,
  form: FormData,
): Promise<GuestActionState> {
  const found = await luxeInvitation(id);
  if ("error" in found) return { error: found.error };
  const text = typeof form.get("list") === "string" ? String(form.get("list")) : "";
  const { guests, problems } = parseGuests(text.slice(0, 200_000));
  if (!guests.length) {
    return {
      error: "No guests found. Put one guest per line: name, phone, group, seats.",
      problems,
    };
  }
  const supabase = await sessionClient();
  const { error } = await supabase.from("guests").insert(
    guests.map((g) => ({
      invitation_id: found.inv.id,
      name: g.name,
      phone: g.phone ? g.phone.slice(0, 40) : null,
      group_label: g.group,
      seats_allowed: g.seats,
    })),
  );
  if (error) return { error: "We couldn't import the list. Please try again.", problems };
  refresh();
  return {
    message: `${guests.length} guest${guests.length === 1 ? "" : "s"} added.`,
    problems,
  };
}

export async function removeGuest(id: string, guestId: string): Promise<GuestActionState> {
  const found = await luxeInvitation(id);
  if ("error" in found) return { error: found.error };
  const supabase = await sessionClient();
  const { error } = await supabase
    .from("guests")
    .delete()
    .eq("id", guestId)
    .eq("invitation_id", found.inv.id);
  if (error) return { error: "We couldn't remove this guest." };
  refresh();
  return {};
}

/** Remember that the couple opened WhatsApp to send this guest their link. */
export async function markSent(id: string, guestId: string): Promise<GuestActionState> {
  const found = await luxeInvitation(id);
  if ("error" in found) return { error: found.error };
  const supabase = await sessionClient();
  await supabase
    .from("guests")
    .update({ sent_at: new Date().toISOString() })
    .eq("id", guestId)
    .eq("invitation_id", found.inv.id);
  refresh();
  return {};
}
