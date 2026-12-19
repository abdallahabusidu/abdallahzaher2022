import "../styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Analytics } from "@vercel/analytics/next";
import PageTransition from "../components/PageTransition";

const SITE = "https://abdallahzaher2022.vercel.app";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" href="/icon-192.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* link previews (LinkedIn, WhatsApp, X): pages override title/description */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Abdallah Zaher" />
        <meta property="og:image" content={`${SITE}/og.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="Painted key art of Abdallah Zaher sitting on a pink convertible in Dubai"
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={`${SITE}/og.jpg`} />
      </Head>
      <Component {...pageProps} />
      <PageTransition />
      <Analytics />
    </>
  );
}
