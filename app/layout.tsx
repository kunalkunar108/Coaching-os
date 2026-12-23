import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CoachingOS — Run your institute with clarity",
  description: "A connected workspace for admissions, students, fees, attendance and academic operations.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
