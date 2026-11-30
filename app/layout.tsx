import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task Management Dashboard",
  description: "Advanced Task Management and Team Analytics Dashboard",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
