import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Libre_Franklin } from "next/font/google";
import "./globals.css";

const text = Libre_Franklin({ subsets: ["latin"], variable: "--font-text", display: "swap" });

export const metadata: Metadata = {
  title: "SafeHours: how long a home stays safe in a heat wave blackout",
  description:
    "Simulate a home's indoor heat during a real heat wave when the power fails, see how many hours until conditions become dangerous, and compare upgrades like cool roofs, shading and a battery-powered cool room.",
};
export const viewport: Viewport = { themeColor: "#1a1f2b", width: "device-width", initialScale: 1 };

const NAV = [
  ["/simulate", "Simulate"],
  ["/compare", "Compare"],
  ["/method", "Method"],
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={text.variable}>
      <body className="min-h-screen flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 bg-white px-3 py-2 rounded z-50">Skip to content</a>
        <header className="border-b-4 border-rule bg-white">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-extrabold"><Logo />SafeHours</Link>
            <ul className="flex items-center text-[15px] sm:gap-1 sm:text-base">
              {NAV.map(([href, label]) => (
                <li key={href}><Link className="block px-1.5 py-2 font-semibold underline-offset-4 hover:underline sm:px-3" href={href}>{label}</Link></li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="border-t border-line bg-paper">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-6 text-sm text-muted">
            <p>
              SafeHours is a planning and teaching tool built on a simplified building model. It doesn&apos;t predict conditions in any specific
              home. In a heat emergency, follow local health guidance, and call 911 for signs of heat stroke.
            </p>
            <p>Weather: NASA POWER hourly data (power.larc.nasa.gov). Heat index: NOAA/NWS Rothfusz regression.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
