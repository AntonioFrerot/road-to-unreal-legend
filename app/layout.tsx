import type { Metadata, Viewport } from "next"
import { Big_Shoulders, Outfit } from "next/font/google"
import { AccountProvider } from "@/components/account-provider"
import { PrizeWheel } from "@/components/prize-wheel"
import { CosmicBackground } from "@/components/background"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { metadataBaseFromEnv } from "@/lib/url"
import "./globals.css"

const display = Big_Shoulders({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display-face",
  adjustFontFallback: false,
})

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-outfit",
})

export const metadata: Metadata = {
  metadataBase: metadataBaseFromEnv(),
  title: {
    default: "Road to Unreal Legend",
    template: "%s · Road to Unreal Legend",
  },
  description:
    "Deux joueurs, un live Fortnite sans interruption, un seul objectif : Unreal Legend. Les spectateurs peuvent contribuer et compliquer la progression.",
  applicationName: "Road to Unreal Legend",
  openGraph: {
    title: "Road to Unreal Legend",
    description: "Deux joueurs. Un live infini. Un seul objectif.",
    locale: "fr_FR",
    type: "website",
  },
}

export const viewport: Viewport = {
  themeColor: "#08080F",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${display.variable} ${outfit.variable} h-full antialiased`}>
      <body className="relative isolate flex min-h-full flex-col bg-void text-paper">
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <CosmicBackground />
        <AccountProvider>
          <div className="flex min-h-full flex-1 flex-col overflow-x-clip">
            <SiteHeader />
            <main id="contenu" className="relative z-10 flex-1">
              {children}
            </main>
            <SiteFooter />
          </div>
          <PrizeWheel />
        </AccountProvider>
      </body>
    </html>
  )
}
