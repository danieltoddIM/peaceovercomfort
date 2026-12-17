import { Analytics } from '@vercel/analytics/next';
import "./enhancements.css";
import "./reader-extras.css";
import "./signup-feedback.css";

const MOTION_BOOT = `(function(){try{var d=document.documentElement;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window))return;d.classList.add("fx");setTimeout(function(){if(!d.classList.contains("fx-ready"))d.classList.remove("fx")},2500)}catch(e){}})();`;

// The site's public address, used for link previews. On Vercel this follows the
// production domain automatically; NEXT_PUBLIC_SITE_URL can override it.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Peace Over Comfort by Daniel Todd",
  description:
    "Peace Over Comfort by Daniel Todd, with a companion Bible study, Scripture memory guide, and 12 free songs for readers.",
  openGraph: {
    title: "Peace Over Comfort by Daniel Todd",
    description: "Peace doesn't have to wait for the problem to be solved.",
    type: "website",
    siteName: "Peace Over Comfort",
  },
  twitter: {
    card: "summary_large_image",
    title: "Peace Over Comfort by Daniel Todd",
    description: "Peace doesn't have to wait for the problem to be solved.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap"
        />
      </head>
      <body style={{ margin: 0 }}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
