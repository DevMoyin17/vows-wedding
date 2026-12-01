/**
 * RSVP contract shared by the reply form (client) and the server actions in
 * app/(site)/i/[slug]/actions.ts. Guests never talk to Supabase directly.
 */

export type ReplyChoice = "accepts" | "declines";

export type SavedReply = {
  name: string;
  choice: ReplyChoice;
  attendingCount: number;
  note: string | null;
  updatedAt: string;
};

/** Error codes raised by the database guest API, plus "network". */
export type RsvpErrorCode =
  | "invitation_not_found"
  | "guest_not_found"
  | "rsvp_closed"
  | "invalid_choice"
  | "invalid_count"
  | "too_many_seats"
  | "name_required"
  | "invalid_phone"
  | "note_too_long"
  | "network";

export const RSVP_ERROR_CODES: readonly RsvpErrorCode[] = [
  "invitation_not_found",
  "guest_not_found",
  "rsvp_closed",
  "invalid_choice",
  "invalid_count",
  "too_many_seats",
  "name_required",
  "invalid_phone",
  "note_too_long",
  "network",
];

export type RsvpResult = { ok: true; reply: SavedReply } | { ok: false; error: RsvpErrorCode };

export type PersonalReplyInput = {
  slug: string;
  token: string;
  choice: ReplyChoice;
  count: number;
  note: string | null;
};

export type SharedReplyInput = {
  slug: string;
  name: string;
  phone: string;
  choice: ReplyChoice;
  count: number;
  note: string | null;
};

/** Friendly copy for each error, shown under the form. */
export const RSVP_ERROR_COPY: Record<RsvpErrorCode, string> = {
  invitation_not_found: "This invitation is no longer accepting replies.",
  guest_not_found: "We couldn't find your personal invitation. Please use the link you were sent.",
  rsvp_closed: "Replies have now closed. Please contact the couple directly.",
  invalid_choice: "Please choose whether you can attend.",
  invalid_count: "Please choose how many people are coming.",
  too_many_seats: "That's more seats than your invitation allows.",
  name_required: "Please enter your name.",
  invalid_phone: "Please enter a valid phone number, e.g. 0803 123 4567.",
  note_too_long: "Please keep your message under 1,000 characters.",
  network: "We couldn't send your reply. Please check your connection and try again.",
};

/**
 * Replies made through the shared link are remembered on this device so a
 * returning guest sees "you've replied". Personal-link replies come from the
 * database instead.
 */
const storageKey = (slug: string) => `vows:reply:${slug}`;

export function readRememberedReply(slug: string): SavedReply | null {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    return raw ? (JSON.parse(raw) as SavedReply) : null;
  } catch {
    return null;
  }
}

export function rememberReply(slug: string, reply: SavedReply): void {
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(reply));
  } catch {
    /* private mode: the UI still confirms */
  }
}

export function forgetReply(slug: string): void {
  try {
    window.localStorage.removeItem(storageKey(slug));
  } catch {
    /* noop */
  }
}
