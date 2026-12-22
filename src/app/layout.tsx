import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AST · Accessories Search Tool",
  description: "Search automotive accessories and stock by branch, supplier and bulk warehouse.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
