import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { SITE_ICONS, SITE_NAME, SITE_URL } from "@/lib/site";
import { Toaster } from "@/features/toast/Toaster";
import "./app.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  robots: { index: false, follow: false },
  icons: SITE_ICONS,
};

/**
 * Root layout for the signed-in apps: the admin and couple dashboards.
 * Only these routes load Tailwind, so it can never restyle a guest invitation.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
