import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Captain & Pro Challenge | Spread a Smile", description: "Bid to take on Tim as Captain and Shane as the Pro, supporting Spread a Smile." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
