"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent, type Consent } from "@/lib/analytics/consent";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;

const SAFE_ID = /^[A-Za-z0-9-]+$/;

/**
 * Carga GA4, Meta Pixel y TikTok Pixel SOLO con permiso y solo si hay ID configurado. Si la persona
 * retira el permiso, se recarga la página para descargar los scripts (no hay forma limpia de
 * apagarlos en caliente).
 */
export function AnalyticsScripts() {
  const [consent, setConsent] = useState<Consent | null>(null);

  useEffect(() => {
    const sync = () => setConsent(readConsent());
    const t = setTimeout(sync, 0);
    const onChange = (e: Event) => {
      const next = (e as CustomEvent<Consent>).detail;
      setConsent((prev) => {
        if ((prev?.analytics && !next.analytics) || (prev?.marketing && !next.marketing))
          location.reload();
        return next;
      });
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => {
      clearTimeout(t);
      window.removeEventListener(CONSENT_EVENT, onChange);
    };
  }, []);

  if (!consent) return null;
  const ga = consent.analytics && GA4_ID && SAFE_ID.test(GA4_ID) ? GA4_ID : null;
  const meta =
    consent.marketing && META_PIXEL_ID && SAFE_ID.test(META_PIXEL_ID) ? META_PIXEL_ID : null;
  const tiktok =
    consent.marketing && TIKTOK_PIXEL_ID && SAFE_ID.test(TIKTOK_PIXEL_ID) ? TIKTOK_PIXEL_ID : null;

  return (
    <>
      {ga && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${ga}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga}');`}
          </Script>
        </>
      )}
      {meta && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');fbq('track','PageView');`}
        </Script>
      )}
      {tiktok && (
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${tiktok}');ttq.page()}(window,document,'ttq');`}
        </Script>
      )}
    </>
  );
}
