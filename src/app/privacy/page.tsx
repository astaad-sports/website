import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, StoreDetails, type LegalSection } from "@/components/storefront/legal-page";
import { pageMetadata } from "@/lib/seo/metadata";
import { getStoreSettings } from "@/lib/settings/store";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description: "What personal data Astaad Sports collects, why, who it is shared with, and your rights.",
  path: "/privacy",
});

const UPDATED = "17 December 2026";

/**
 * Privacy policy. Describes what the site actually does: Firebase sign-in,
 * orders in our database, Razorpay payments, order emails through Resend,
 * WhatsApp order updates and chat through Meta for those who ask (see
 * src/lib/whatsapp),
 * courier hand-off, one sign-in cookie and a cart in local storage (copied
 * to a signed-in customer's account), one cart reminder by email (see
 * src/lib/cart-reminders) with a link to stop them,
 * Google Analytics counting visits and Google Ads counting the orders its
 * ads lead to, and the Meta Pixel counting visits for our Facebook and
 * Instagram ads (see src/lib/analytics.ts), Google
 * Customer Reviews asking about a survey once an order is paid (see
 * src/lib/customer-reviews.ts) and showing its badge in the footer, and the
 * Google map of the shop in the footer (see src/lib/store-location.ts).
 * Update it when any of that changes.
 */
export default async function PrivacyPage() {
  const settings = await getStoreSettings();
  const store = settings.storeName;

  const sections: LegalSection[] = [
    {
      id: "who-we-are",
      title: "Who we are",
      body: (
        <p>
          {store} runs this website and decides how your personal data is used, which makes us responsible for
          it under India’s Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.
          Our contact details are at the <a href="#contact">end of this policy</a>.
        </p>
      ),
    },
    {
      id: "what-we-collect",
      title: "What we collect",
      body: (
        <ul>
          <li>
            <strong>Your account:</strong> your name, email address and, if you sign in with Google, your profile
            photo. Google Firebase handles sign-in for us, so we never see or store your password.
          </li>
          <li>
            <strong>Your orders:</strong> the name, mobile number and delivery address you enter at checkout,
            your email address, what you bought (including any name you asked us to engrave), prices, coupons
            and the order’s delivery status.
          </li>
          <li>
            <strong>Your cart:</strong> if you are signed in, a copy of what is in your cart, kept with your
            account so it is there on your other devices and for the reminder described below.
          </li>
          <li>
            <strong>Payments:</strong> the payment and order references Razorpay gives us, and whether the
            payment succeeded. Your card, UPI and bank details go straight to Razorpay; we never see them.
          </li>
          <li>
            <strong>Messages:</strong> whatever you tell us when you contact us.
          </li>
          <li>
            <strong>Technical data:</strong> our hosting provider keeps short-lived logs of visits, such as IP
            address, browser and pages requested, to run the website and keep it secure.
          </li>
          <li>
            <strong>Visits:</strong> Google Analytics counts visits to the website: the pages viewed, the kind
            of device and browser, the city or region the visit comes from, and the website or search that led
            to us. It also counts shopping steps: a product viewed or added to the cart, a checkout started,
            and an order paid, with the order’s number, its items and its amount. We do not send it your name,
            email address, mobile number or delivery address.
          </li>
          <li>
            <strong>Ads:</strong> when you come to us from one of our Google ads, Google Ads notes the visit,
            and if you then place an order it receives the order’s number and amount, so we can see which ads
            lead to orders.
          </li>
          <li>
            <strong>Facebook and Instagram ads:</strong> the Meta Pixel tells Meta which pages of the website
            you visit, so we can see how our Facebook and Instagram ads do and show them to people likely to be
            interested.
          </li>
        </ul>
      ),
    },
    {
      id: "how-we-use-it",
      title: "How we use it",
      body: (
        <>
          <p>We use your data only to:</p>
          <ul>
            <li>take payment for, prepare, engrave and deliver your orders;</li>
            <li>
              email you when your order is confirmed, packed, shipped, delivered, cancelled or refunded, or when
              its tracking details change;
            </li>
            <li>show your orders and their tracking in your account;</li>
            <li>
              send you WhatsApp messages when your order is placed, ships and is delivered, if you ask for them
              (the tick box at checkout, the notice under Buy now, or linking WhatsApp to your account), and
              answer your messages to our WhatsApp. Reply STOP at any time to stop the updates;
            </li>
            <li>
              send you one reminder by email if items are left in your cart for a day without an order: about
              the cart on your account if you are signed in, or after a checkout whose payment didn’t finish.
              Every reminder has a link to stop them;
            </li>
            <li>
              let Google ask you, once your order is confirmed, whether it may email you a short survey about
              your purchase;
            </li>
            <li>answer your questions and handle returns, refunds and complaints;</li>
            <li>prevent fraud and keep the website and your account secure;</li>
            <li>
              see how many people visit, which pages they use and which visits lead to an order, so we can
              improve the website;
            </li>
            <li>keep the invoices and records that GST and other laws require.</li>
          </ul>
          <p>
            We do not sell your data. Apart from that one cart reminder, we will only
            send you marketing messages if you ask us to.
          </p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "Who we share it with",
      body: (
        <>
          <p>We share only what each service needs to do its job for us:</p>
          <ul>
            <li>
              <strong>Razorpay</strong> processes payments, and receives your name, email address, mobile number
              and the order amount. Where Buy now opens Razorpay’s own checkout window, you give Razorpay your
              mobile number and delivery address there, and Razorpay passes them to us with your order.
            </li>
            <li>
              <strong>Resend</strong> sends our order emails and cart reminders, and receives your name, email
              address, mobile number, order details, delivery address and, for a reminder, what was in your cart.
            </li>
            <li>
              <strong>Meta (WhatsApp)</strong> carries our WhatsApp messages, and receives your WhatsApp number,
              your first name and your order number, amount, items, courier and tracking number.
            </li>
            <li>
              <strong>Couriers</strong> such as Trackon Couriers and Delhivery receive your name, mobile number
              and delivery address to deliver your parcel.
            </li>
            <li>
              <strong>Google Firebase</strong> manages sign-in and your login details.
            </li>
            <li>
              <strong>Google Analytics</strong> counts visits and orders, and receives the pages you view, your
              device and browser, your approximate location, and, for an order, its number, items and amount.
            </li>
            <li>
              <strong>Google Ads</strong> runs our ads. It receives your visits to the website, and an order’s
              number and amount, to count which ads lead to orders, and may use your visits to show our ads to
              you elsewhere. You can turn off personalised ads in{" "}
              <a href="https://myadcenter.google.com" target="_blank" rel="noopener noreferrer">
                Google’s My Ad Center
              </a>
              .
            </li>
            <li>
              <strong>Meta (Facebook and Instagram)</strong> runs our Facebook and Instagram ads. Through the Meta
              Pixel it receives the pages you visit on the website, your IP address, device and browser, and may
              use them to show our ads to you on Facebook and Instagram. You can manage this in your Facebook or
              Instagram ad preferences.
            </li>
            <li>
              <strong>Google Customer Reviews</strong> asks, when your order is confirmed, whether Google may
              email you a short survey about your purchase. To ask, it receives your email address, your order
              number, the country we deliver to and the date we expect your order to arrive. Google emails you
              the survey only if you say yes. Its badge at the foot of our pages is loaded from Google, which
              sees your IP address, device and browser when it loads.
            </li>
            <li>
              <strong>Google Maps</strong> shows the map of our shop at the foot of our pages. The map is loaded
              from Google when you scroll to it, and Google sees your IP address, device and browser when it
              loads, under Google’s privacy policy. Nothing about you is sent with it.
            </li>
            <li>
              <strong>Neon</strong> hosts our database, and <strong>Cloudflare</strong> hosts the website
              and its photos and videos.
            </li>
            <li>
              <strong>Government authorities,</strong> such as tax or law enforcement authorities, when the law
              requires it.
            </li>
          </ul>
          <p>
            Some of these services store data outside India, for example in Singapore or the United States. We
            use established providers that protect data to recognised security standards.
          </p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and your browser",
      body: (
        <>
          <p>We use these cookies:</p>
          <ul>
            <li>
              <strong>astaad_session</strong> keeps you signed in. It is set when you sign in and lasts up to 14
              days, or until you sign out.
            </li>
            <li>
              <strong>_ga</strong> and a second cookie whose name starts with <strong>_ga_</strong> are set by
              Google Analytics to tell one visit from another. They last up to two years and do not say who you
              are. You can refuse them by blocking cookies in your browser, or with{" "}
              <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
                Google’s opt-out add-on
              </a>
              ; the website works the same without them.
            </li>
            <li>
              <strong>_gcl_au</strong>, and <strong>_gcl_aw</strong> when you arrive from one of our ads, are set
              by Google Ads to connect an order with the ad that led to it. They last up to 90 days and can be
              refused the same way.
            </li>
            <li>
              <strong>_fbp</strong>, and <strong>_fbc</strong> when you arrive from one of our Facebook or
              Instagram ads, are set by the Meta Pixel to tell one visit from another and connect it with the ad
              that led to it. They last up to 90 days and can be refused by blocking cookies in your browser.
            </li>
          </ul>
          <p>
            Your cart and any coupon you enter are saved in your browser’s local storage, on your device, until
            you check out. If you are signed in, a copy of the cart is also kept with your account. Google’s sign-in window, Google’s review badge and its survey question on your
            order confirmation, the Google map of our shop, and Razorpay’s payment window may set their own
            cookies under their own privacy policies, for example to prevent fraud. When the home page shows our
            Instagram posts through Instagram’s own embed, Instagram may set cookies too, under Meta’s privacy
            policy.
          </p>
        </>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <ul>
          <li>Your account, until you ask us to delete it.</li>
          <li>
            Orders, invoices and payment records, for as long as tax and accounting laws require. For GST, that
            is six years from the due date of the annual return for the year of the order.
          </li>
          <li>Your saved cart, until you empty it or check out.</li>
          <li>
            A record of each cart reminder we sent, and your request to stop them, so we never send more than
            we said.
          </li>
          <li>Messages, for as long as we need them to resolve your request.</li>
        </ul>
      ),
    },
    {
      id: "your-rights",
      title: "Your rights",
      body: (
        <>
          <p>You can ask us to:</p>
          <ul>
            <li>tell you what personal data we hold about you and who we have shared it with;</li>
            <li>correct, complete or update it;</li>
            <li>delete your account and data, except records the law requires us to keep;</li>
            <li>withdraw your consent, which stops future use (though we then cannot take new orders from you);</li>
            <li>let someone you nominate act for you if you die or cannot act yourself.</li>
          </ul>
          <p>
            Contact us from the email address on your account, or with your order number, so we can confirm it
            is you. We will reply within 30 days. If you are not satisfied with our reply, you can complain to the
            Data Protection Board of India.
          </p>
        </>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: (
        <p>
          The website uses encrypted connections (HTTPS), passwords are handled by Google Firebase, payments by
          Razorpay, and only the store’s staff can see order details. No system is completely secure. If a
          breach affects your data, we will tell you and the authorities as the law requires.
        </p>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: (
        <p>
          Our website is for adults. If you are under 18, a parent or guardian must place orders for you. We do
          not knowingly collect children’s data without a parent’s or guardian’s consent.
        </p>
      ),
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: (
        <p>
          We will update this policy when we change how we use personal data, and the date at the top shows the
          latest version. For significant changes, we will also tell you by email or on the website.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact and grievances",
      body: (
        <>
          <p>
            For privacy questions, requests or complaints, contact us using the details below. Our grievance
            officer is the owner of {store}.
          </p>
          <StoreDetails settings={settings} />
          <p>
            Buying from us is also covered by our <Link href="/terms">terms of service</Link>.
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      title="Privacy policy"
      updated={UPDATED}
      intro={
        <p>
          What personal data {store} collects when you shop with us, why we need it, who we share it with, and
          how you can see, change or delete it.
        </p>
      }
      sections={sections}
    />
  );
}
