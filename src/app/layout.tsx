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
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("cs-theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}',
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
