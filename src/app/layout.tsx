import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  applicationName: "CS Soluções Digitais",
  title: "CS Soluções Digitais",
  description:
    "Desenvolvimento de Landing Pages, sistemas e ferramentas digitais.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
