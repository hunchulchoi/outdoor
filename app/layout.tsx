import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "FEELD — 밖에서 보내는 좋은 하루",
  description: "좋은 캠핑장을 발견하고 날짜별로 예약하는 아웃도어 큐레이션 서비스",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
