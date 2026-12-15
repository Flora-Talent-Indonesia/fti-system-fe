import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import Script from "next/script";
import { GlobalToaster } from "@/components/GlobalToaster";
import { RemoteDataGate } from "@/components/RemoteDataGate";
import "./globals.css";

const sessionGuard = `(function(){
  function kick(){
    try {
      var path = location.pathname;
      if (path === "/login" || path.indexOf("/login/") === 0) return;
      if (!localStorage.getItem("fti_auth_token")) {
        document.documentElement.style.visibility = "hidden";
        location.replace("/login");
      }
    } catch (e) {}
  }
  kick();
  window.addEventListener("pageshow", function (event) { if (event.persisted) kick(); });
  window.addEventListener("popstate", kick);
})();`;

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["700", "800"],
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
      className={`${inter.variable} ${montserrat.variable} h-full antialiased`}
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
