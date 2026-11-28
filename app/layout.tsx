import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Vistrium Lead Tracker", description: "Evidence-driven TikTok Shop prospect intelligence" };
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body>{children}</body></html>}
