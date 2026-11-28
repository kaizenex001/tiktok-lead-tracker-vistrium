import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Vistrium Lead Tracker", description: "Evidence-driven TikTok Shop prospect intelligence" };
const theme=`(()=>{try{const t=localStorage.getItem('vistrium-theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark')}catch{}})()`;
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:theme}}/></head><body>{children}</body></html>}
