import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import SearchBar from "../components/SearchBar";
import NavBar from "../components/NavBar";
import Footer from "../components/Footer";
import CookieConsent from "../components/CookieConsent";
import Providers from "./providers";
import { SOCIAL_SAME_AS } from "../lib/socialLinks";
import "./globals.css";

const HOMEPAGE_TITLE = "12kebaad — Career, College & Exam Guidance After Class 12";
const HOMEPAGE_DESCRIPTION =
  "12kebaad helps Class 12 students in India find the right career, college & entrance exam with real LPA salary ranges and a free 60-second career match quiz.";

export const metadata: Metadata = {
  title: HOMEPAGE_TITLE,
  description: HOMEPAGE_DESCRIPTION,
  keywords: [
    "career options after 12th", "best career paths after 12th", "career options after 12th science", 
    "career paths after 12th commerce", "career options after 12th arts", "high salary careers after 12th", 
    "career guidance India", "top colleges in India", "entrance tests after 12th India", 
    "professional career guide", "12kebaad", "12kebaad.in", "future planning for students",
    "best degrees for science students", "commerce career paths", "arts and humanities careers",
    "CUET coaching guidance", "JEE NEET alternatives", "management careers after 12th",
    "medical paths without NEET", "engineering entrance exams 2025", "government colleges India",
    "career counseling for 12th students", "what to do after school",
    "diploma pathways after 12th", "PCM career options", 
    "PCB career options", "commerce with maths jobs", "humanities scope in India",
    "career predictor after 12th", "personalized career plan", "college matching engine",
    "CA after 12th commerce", "fintech career guide", "stock market career",
    "marketing career after 12th", "e-commerce business after 12th",
    "chartered accountant path", "banking career guide India",
    "data science after 12th", "BCA vs BTech", "aviation pilot training guide",
    "career decision engine", "best colleges India 2026", "top courses after 12th",
    "bba bca btech mbbs bams bds llb courses", "top jobs after class 12", "career roadmap",
    "12th pass government jobs", "creative careers after 12th", "design careers India"
  ],
  metadataBase: new URL("https://12kebaad.in"),
  verification: {
    google: "pLbOeBX0gDt96W34_QrmIs5Qapbz9GTXhGBP0dCk3PM",
  },
  openGraph: {
    title: HOMEPAGE_TITLE,
    description: HOMEPAGE_DESCRIPTION,
    type: "website",
    locale: "en_IN",
    url: "https://12kebaad.in",
    siteName: "12kebaad",
  },
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://12kebaad.in',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </head>
      <body>
        <Providers>
          <NavBar />
          <main className="main-content">
            {children}
          </main>
          <Footer />
          <CookieConsent />
        </Providers>

        {/* Website & Organization Structured Data for Search & AI Engines */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://12kebaad.in/#organization",
                  "name": "12kebaad",
                  "alternateName": "12kebaad.in",
                  "url": "https://12kebaad.in/",
                  "logo": "https://12kebaad.in/logo.png",
                  "description": HOMEPAGE_DESCRIPTION,
                  "sameAs": SOCIAL_SAME_AS
                },
                {
                  "@type": "WebSite",
                  "@id": "https://12kebaad.in/#website",
                  "name": "12kebaad",
                  "alternateName": ["12kebaad.in", "12 Ke Baad"],
                  "url": "https://12kebaad.in/",
                  "publisher": { "@id": "https://12kebaad.in/#organization" },
                  "potentialAction": {
                    "@type": "SearchAction",
                    "target": "https://12kebaad.in/search?q={search_term_string}",
                    "query-input": "required name=search_term_string"
                  }
                }
              ]
            }).replace(/</g, "\\u003c")
          }}
        />

        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`} strategy="afterInteractive" />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');
              `}
            </Script>
          </>
        )}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
