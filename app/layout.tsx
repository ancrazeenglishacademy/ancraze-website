import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import ScrollToTop from "./componets/ScrollToTop";
import Analytics from "./componets/Analytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://www.ancraze.com";

export const viewport: Viewport = {
  themeColor: "#2A0066",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Spoken English Course in Bangla Online | ANCRAZE",
    template: "%s | ANCRAZE",
  },
  description:
    "Join the Ancraze spoken English course in Bangla. Learn with our 20 Codes Method and app, with personal trainer courses. Enrol on WhatsApp today.",
  applicationName: "Ancraze English Academy",
  keywords: [
    "spoken english course in bangla",
    "learn spoken english in bengali",
    "best spoken english course in bangla language",
    "ancraze english academy",
    "20 codes method",
    "spoken english bangla",
    "english speaking practice",
    "personal english trainer",
    "bangla to english speaking",
    "spoken english kolkata",
    "online english speaking class bangla",
    "learn english in bangla app",
  ],
  authors: [{ name: "Ancraze English Academy", url: SITE_URL }],
  creator: "Ancraze English Academy",
  publisher: "Ancraze English Academy",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon.ico",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    alternateLocale: ["en_US", "bn_BD"],
    url: SITE_URL,
    siteName: "Ancraze English Academy",
    title: "Spoken English Course in Bangla Online | Ancraze",
    description:
      "Join the Ancraze spoken English course in Bangla. Learn with our 20 Codes Method and app, with personal trainer courses. Enrol on WhatsApp today.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Ancraze English Academy - Speak English with Our 20 Codes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Spoken English Course in Bangla Online | Ancraze",
    description:
      "Join the Ancraze spoken English course in Bangla. Learn with our 20 Codes Method and app, with personal trainer courses. Enrol on WhatsApp today.",
    images: ["/og-image.png"],
  },
  verification: {
    google: "googlea4aabef345f51e31",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "education",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: "Ancraze English Academy",
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        image: `${SITE_URL}/og-image.png`,
        description:
          "Best Spoken English Course in Bangla Language using our 20 Codes Method, personal speaking trainers, and structured daily practice.",
        telephone: "+91 93824 52699",
        email: "Ancrazeenglishacademy@gmail.com",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Abedin Arcade, Tiljala Rd, 3D, Gobra",
          addressLocality: "Kolkata",
          addressRegion: "West Bengal",
          postalCode: "700046",
          addressCountry: "IN",
        },
        sameAs: [
          "https://www.instagram.com/ancrazeenglish",
          "https://www.facebook.com/share/19tbcqR6iw/",
          "https://www.youtube.com/@AncrazeEnglishAcademy",
          "https://play.google.com/store/apps/details?id=app.ancraze.com",
          "https://apps.apple.com/in/app/ancraze/id6773675253",
        ],
      },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      "url": SITE_URL,
            "name": "Ancraze",
      "alternateName": "Ancraze English Academy", 
      "publisher": {
        "@id": `${SITE_URL}/#organization`
      },
      "inLanguage": "en-IN"
    },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <ScrollToTop />
        <Analytics />
        {children}
      </body>
    </html>
  );
}
