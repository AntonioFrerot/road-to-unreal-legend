import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Overlay OBS",
  robots: { index: false, follow: false },
}

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="overlay-root" data-overlay="true">
      <style>{`
        html, body {
          background: transparent !important;
          background-color: transparent !important;
        }
        body > .cosmos,
        body > .skip-link,
        body > header,
        body > footer,
        body .wheel-fab {
          display: none !important;
        }
        #contenu {
          background: transparent !important;
        }
        .overlay-root {
          position: relative;
          z-index: 100;
          min-height: 100vh;
          background: transparent;
          pointer-events: none;
        }
      `}</style>
      {children}
    </div>
  )
}
