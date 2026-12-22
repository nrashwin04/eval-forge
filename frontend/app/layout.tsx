import type { Metadata } from "next";
import { QueryProvider } from "../components/query-provider";
import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
export const metadata: Metadata = {
  title: "EvalForge",
  icons: { icon: "/icon.svg" },
  description: "Local AI agent evaluation workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
