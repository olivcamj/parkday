import type { Metadata, Viewport } from "next";
import { Bangers, Nunito, Shantell_Sans } from "next/font/google";
import { CometZoom } from "@/components/comet/CometZoom";
import { Footer } from "@/components/layout/Footer";
import { StoreHydration } from "@/components/store/StoreHydration";
import "./globals.css";

// The three comic fonts. globals.css reads these variables in --font-display, --font-bubble and --font-body.
const bangers = Bangers({
  variable: "--font-bangers",
  weight: "400", // Bangers only comes in one weight
  subsets: ["latin"],
});

const shantellSans = Shantell_Sans({
  variable: "--font-shantell",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Park Day",
  description: "One-day Universal Orlando planner: live waits, Ride Quest and saved spots.",
  // public/manifest.json: name and Comet icons for "Add to Home Screen" on Android.
  // The iPhone uses app/apple-icon.png (Next adds that link by itself) plus these appleWebApp settings.
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Park Day",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#fff8ee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bangers.variable} ${shantellSans.variable} ${nunito.variable} h-full antialiased`}>
      {/* Full screen height: the page's PageBody scrolls, and the footer (credits + tab bar) stays at the bottom. */}
      <body className="flex h-dvh flex-col">
        <StoreHydration />
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <Footer />
        {/* Comet swoops across on tab changes. Decoration only: never blocks taps. */}
        <CometZoom />
      </body>
    </html>
  );
}
