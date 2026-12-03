import type { ReactNode } from "react";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Desk landscape JPEG preview",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}