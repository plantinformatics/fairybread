import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import { cookies } from "next/headers";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import SidebarToggle from "@/components/sidebar-toggle"
import ThemeToggle from "@/components/theme-toggle"
import { ThemeProvider } from "@/context/theme-context"
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { PcaDataProvider } from "@/context/pca-data-context"
import { PreferencesProvider } from "@/context/preferences-context";
import { CustomListProvider } from "@/context/custom-list-context";
import { TourProvider } from "@/context/tour-context";
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import "./globals.css";

import BreadCrumbNav from "@/components/bread-crumb-nav"
import { AppToaster } from "@/components/app-toaster"

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FairyBread",
  description: "Interactive data visualization tool for exploring Principal Component Analysis (PCA) of crop genetic diversity",
};

function AppFrame({
  children,
  defaultOpen,
}: Readonly<{
  children: React.ReactNode;
  defaultOpen?: boolean;
}>) {
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar />
      <SidebarInset className="min-w-0 overflow-x-clip pr-3 pl-2"> {/* right is larger to account for the scroll. `clip`, as `hidden` stops `sticky` working */}
        <div className="py-3 z-50 flex items-center gap-2">
          <SidebarToggle />
          <BreadCrumbNav />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}

async function AppFrameWithCookie({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Closed unless the user has opened it before.
  // Don't wrap `cookies()` in try/catch: Next rejects it on purpose while prerendering.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";

  return <AppFrame defaultOpen={defaultOpen}>{children}</AppFrame>
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Browser extensions (e.g. Scribe) add attributes to <html> before React hydrates.
    // This only covers <html>'s own attributes, so mismatches further down still warn.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <NuqsAdapter>
          <Suspense fallback={null}>
            <ThemeProvider>
              <AppToaster />
              <PreferencesProvider>
                {/* PcaDataProvider owns the shared fetch state — must sit inside
                  NuqsAdapter (already the parent) so useQueryState works */}
                <PcaDataProvider>
                  {/* Keeps a list per crop, so it reads the crop from PcaDataProvider */}
                  <CustomListProvider>
                    <TourProvider>
                      <AppFrameWithCookie>{children}</AppFrameWithCookie>
                    </TourProvider>
                  </CustomListProvider>
                </PcaDataProvider>
              </PreferencesProvider>
            </ThemeProvider>
          </Suspense>
        </NuqsAdapter>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
