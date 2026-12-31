import type { Metadata } from "next";
import "./style.css";
import { Providers } from "./providers";
export const metadata: Metadata = {
  title: "객실 운영 데스크",
  description: "객실 사용 중지와 예약 영향 관리",
  icons: {
    icon: [
      { url: "/brand/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/brand/favicon.ico",
    apple: "/brand/apple-touch-icon.png",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
