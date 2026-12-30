import type { Metadata } from "next";
import { manrope } from "@/lib/fonts";
import { ToastProvider } from "@/components/ui/toast";
import { RafterDemoProvider } from "@/providers/rafter-demo-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAFTER — Build Your Next.",
  description:
    "A connected ecosystem for people, skills, opportunities and ideas. From learning to earning, Rafter brings it all together.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${manrope.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F8F7] text-[#171A18] font-sans font-normal">
        <ToastProvider>
          <RafterDemoProvider>{children}</RafterDemoProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
