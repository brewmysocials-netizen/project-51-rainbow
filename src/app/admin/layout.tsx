import { Hanken_Grotesk } from "next/font/google";

const font = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-admin" });

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className={font.variable}>{children}</div>;
}
