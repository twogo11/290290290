import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "290 Archive",
  description: "A walk through the 290 gallery.",
};

export const viewport: Viewport = { themeColor: "#040713", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
