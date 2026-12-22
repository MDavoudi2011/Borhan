import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Vazirmatn } from "next/font/google";
import Script from "next/script";
import { AuthProvider } from "@/components/auth/auth-provider";
import { ThemeInitializer } from "@/components/theme-toggle";
import { getSiteUrl } from "@/lib/site";
import "katex/dist/katex.min.css";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("borhan_theme");if(t==="dark"){document.documentElement.classList.add("dark");}else if(t==="light"){document.documentElement.classList.remove("dark");}}catch(e){}})();`;

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-vazirmatn",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "برهان | یادگیری تعاملی اثبات با Lean 4",
  description:
    "پلتفرم فارسی و تعاملی یادگیری اثبات قضایای ریاضی و منطق صوری با Lean 4.",
  openGraph: {
    title: "برهان | یادگیری تعاملی اثبات با Lean 4",
    description:
      "پلتفرم فارسی و تعاملی یادگیری اثبات قضایای ریاضی و منطق صوری با Lean 4.",
    locale: "fa_IR",
    type: "website",
    siteName: "برهان",
  },
  twitter: {
    card: "summary_large_image",
    title: "برهان | یادگیری تعاملی اثبات با Lean 4",
    description:
      "پلتفرم فارسی و تعاملی یادگیری اثبات قضایای ریاضی و منطق صوری با Lean 4.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F5FA" },
    { media: "(prefers-color-scheme: dark)", color: "#0E131B" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${vazirmatn.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col overflow-x-clip bg-background text-foreground">
        <Script id="borhan-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeInitializer />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
