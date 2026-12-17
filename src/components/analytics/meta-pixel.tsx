"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/**
 * The Meta Pixel (Facebook and Instagram ads), loaded once the page is
 * interactive. Meta's snippet counts a PageView on load, and Meta's script
 * counts each later move between pages by itself (it watches the browser
 * history), so nothing here tracks route changes. The admin is left out, like
 * Google Analytics. The root layout decides whether there is an `id` at all
 * (see metaPixelId).
 */
export function MetaPixel({ id }: { id: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${id}');
fbq('track', 'PageView');`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`}
        />
      </noscript>
    </>
  );
}
