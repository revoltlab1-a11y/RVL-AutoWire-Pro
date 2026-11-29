import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SwRegister } from "@/components/SwRegister";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RVL AutoWire Pro — Offline Vehicle Wiring Diagrams",
  description:
    "Fast offline-first automotive wiring diagrams, pinouts, technician tools, and community notes.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AutoWire Pro",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <SwRegister />
        {children}
      </body>
    </html>
  );
}
