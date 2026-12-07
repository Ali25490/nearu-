import type {Metadata} from "next";import "./globals.css";
export const metadata:Metadata={title:"NearU — Discover more. Experience more.",description:"AI-powered local discovery and community commerce for Incheon."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
