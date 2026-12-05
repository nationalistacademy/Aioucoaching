import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AIOU CMS — College Management System",
    template: "%s · AIOU CMS",
  },
  description: "College management workspace for people, fees, payments and expenses.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="cms-body">{children}</body>
    </html>
  );
}
