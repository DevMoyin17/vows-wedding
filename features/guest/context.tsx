"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { InvitationView } from "@/lib/invitation/view";
import type { SavedReply } from "./lib/rsvp";
import type { Section } from "./lib/sections";

/** The guest behind a personal link (?g=token). Null on the shared link. */
export type GuestInfo = {
  token: string;
  name: string;
  firstName: string;
  seatsAllowed: number;
  reply: SavedReply | null;
};

export type InvitationContextValue = {
  view: InvitationView;
  guest: GuestInfo | null;
  /** "/i/<slug>" */
  base: string;
  /** Sections included by this invitation's package, in page order. */
  sections: Section[];
  /** The couple previewing their draft: nothing is sent, replies are switched off. */
  preview: boolean;
};

const InvitationContext = createContext<InvitationContextValue | null>(null);

export function InvitationProvider({
  value,
  children,
}: {
  value: InvitationContextValue;
  children: ReactNode;
}) {
  return <InvitationContext.Provider value={value}>{children}</InvitationContext.Provider>;
}

/** Everything a scene or component needs about the invitation and the guest. */
export function useInvitation(): InvitationContextValue {
  const value = useContext(InvitationContext);
  if (!value) throw new Error("useInvitation must be used inside <InvitationProvider>");
  return value;
}
