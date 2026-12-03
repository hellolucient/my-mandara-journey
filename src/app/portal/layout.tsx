export const metadata = {
  robots: { index: false, follow: false },
};

export default function PortalRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-background font-sans text-foreground antialiased">{children}</div>;
}