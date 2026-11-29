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
  metadataBase: new URL("https://rvl-autowire-pro.netlify.app"),
  title: "RVL AutoWire Pro — Offline Vehicle Wiring Diagrams",
  description:
    "Fast offline-first automotive wiring diagrams, pinouts, technician tools, and community notes.",
  verification: {
    google: "YOU81wj4ORVh0gMa5Yz3dHLA2DiH12QcHoRLZMI2Kfw",
  },
  openGraph: {
    title: "RVL AutoWire Pro — Auto Electrical Wiring Diagrams",
    description:
      "Fast offline-first automotive wiring diagrams, connector pinouts, and technician tools for workshops & students.",
    url: "https://rvl-autowire-pro.netlify.app",
    siteName: "RVL AutoWire Pro",
    type: "website",
  },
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
