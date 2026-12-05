import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { Nav } from "@/components/Nav";
import { themeScript } from "@/components/ThemeToggle";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "GupShup", template: "%s · GupShup" },
  description: "A friendly, open social space to share posts, memes and culture.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-brand px-4 py-2 text-brand-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Nav user={user} />
        <main id="main" className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6 sm:pb-10">
          {children}
        </main>
      </body>
    </html>
  );
}
