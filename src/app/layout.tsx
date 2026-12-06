import type { Metadata } from "next";
import { DM_Sans, Mulish } from "next/font/google";
import { themeScript } from "@/components/theme/theme";
import "./globals.css";

const mulish = Mulish({ variable: "--font-mulish", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Eat Easy", template: "%s · Eat Easy" },
  description: "Order from your favourite restaurants, get AI-picked dishes for your mood, and earn rewards.",
  openGraph: { images: "/og-image.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The head script adds the "dark" class before React hydrates, hence suppressHydrationWarning.
    <html lang="en" className={`${mulish.variable} ${dmSans.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
