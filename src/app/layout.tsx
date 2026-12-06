import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Noto_Nastaliq_Urdu } from "next/font/google";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { Nav } from "@/components/Nav";
import { ViewerProvider } from "@/components/ViewerProvider";
import { themeScript } from "@/components/ThemeToggle";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT"] });
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: "GupShup · گپ شپ", template: "%s · GupShup" },
  description: "A friendly, open social space to share posts, photos and culture.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1310" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const user = await getCurrentUser();
  return (
    <html lang="en" className={`${geistSans.variable} ${fraunces.variable} ${nastaliq.variable} h-full antialiased`} suppressHydrationWarning>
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
        <ViewerProvider
          viewer={user && { id: user.id, username: user.username, role: user.role, verified: user.emailVerified }}
        >
          <Nav user={user} />
          <main id="main" className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6 sm:pb-10">
            {children}
          </main>
        </ViewerProvider>
      </body>
    </html>
  );
}
