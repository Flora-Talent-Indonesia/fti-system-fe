import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { GlobalToaster } from "@/components/GlobalToaster";
import { RemoteDataGate } from "@/components/RemoteDataGate";
import "./globals.css";

const sessionGuard = `(function(){
  function kick(){
    try {
      var path = location.pathname;
      if (path === "/" || path === "/login" || path.indexOf("/login/") === 0) return;
      if (!localStorage.getItem("fti_auth_token")) {
        document.documentElement.style.visibility = "hidden";
        location.replace("/");
      }
    } catch (e) {}
  }
  kick();
  window.addEventListener("pageshow", function (event) { if (event.persisted) kick(); });
  window.addEventListener("popstate", kick);
})();`;

const inter = localFont({
  src: "./fonts/Inter-Variable.ttf",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const montserrat = localFont({
  src: "./fonts/Montserrat-Variable.ttf",
  variable: "--font-montserrat",
  weight: "100 900",
  display: "swap",
});

const notoSansJp = localFont({
  src: [
    { path: "./fonts/NotoSansJP-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/NotoSansJP-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Flora Talent Indonesia",
  description: "Flora Talent Indonesia — Learning Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${montserrat.variable} ${notoSansJp.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {process.env.NEXT_PUBLIC_DEMO_MODE === "0" ? (
          <Script id="fti-session-guard" strategy="beforeInteractive">
            {sessionGuard}
          </Script>
        ) : null}
        <GlobalToaster />
        <RemoteDataGate>{children}</RemoteDataGate>
      </body>
    </html>
  );
}
