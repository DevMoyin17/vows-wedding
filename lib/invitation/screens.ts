/**
 * Real phone screens of the demo invitations (scripts/capture-screens.mjs),
 * captured at iPhone Pro Max size (440 Ã— 956). The folder is versioned so a
 * recapture never shows a cached old screen: bump both together.
 */
export const SCREENS = "/assets/marketing/screens/v7";

/** the screens' size in CSS pixels, for next/image */
export const SCREEN_SIZE = { width: 440, height: 956 } as const;

export const screen = (name: string) => `${SCREENS}/${name}.webp`;
