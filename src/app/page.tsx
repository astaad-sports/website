import type { Metadata } from "next";

import { HomeMotion } from "@/components/motion/home-motion";
import { JsonLd } from "@/components/seo/json-ld";
import { BatCollection } from "@/components/storefront/bat-collection";
import { Bestsellers } from "@/components/storefront/bestsellers";
import { BrandStory } from "@/components/storefront/brand-story";
import { CategoryTiles } from "@/components/storefront/category-tiles";
import { Craft } from "@/components/storefront/craft";
import { StoreCoupon } from "@/components/storefront/coupon-ticket";
import { CustomerReviews } from "@/components/storefront/customer-reviews";
import { Engineered } from "@/components/storefront/engineered";
import { EnglishWillow } from "@/components/storefront/english-willow";
import { FinalCta } from "@/components/storefront/final-cta";
import { HomeBatBuilder } from "@/components/storefront/home-bat-builder";
import { HomeHero } from "@/components/storefront/hero";
import { InstagramFeed } from "@/components/storefront/instagram-feed";
import { batTile, bestsellerTiles, gearTile } from "@/components/storefront/kit-tiles";
import { MobileTabBar } from "@/components/storefront/mobile-tab-bar";
import { OnSaleRow } from "@/components/storefront/on-sale-row";
import { SiteFooter } from "@/components/storefront/site-footer";
import { SiteHeader } from "@/components/storefront/site-header";
import { SizeGuideSection } from "@/components/storefront/size-guide-section";
import { HOME_TRUST, TrustLine, TrustStrip } from "@/components/storefront/trust-strip";
import { WatchReel } from "@/components/storefront/watch-reel";
import { CUSTOMER_CLIP } from "@/lib/customer-photos";
import { INSTAGRAM_URL } from "@/lib/instagram/model";
import { newYearPhase } from "@/lib/new-year";
import { getStoreCatalogue } from "@/lib/products/catalogue";
import { batCounts, batsInSubcategory, builderBat, categoryStats, onSale } from "@/lib/products/model";
import { summariseReviews } from "@/lib/reviews/model";
import { getPublishedReviews } from "@/lib/reviews/store";
import { pageMetadata } from "@/lib/seo/metadata";
import { storeJsonLd } from "@/lib/seo/structured-data";
import { getStoreSettings } from "@/lib/settings/store";
import { siteUrl } from "@/lib/site";
import { siteImage } from "@/lib/site-images";

export const metadata: Metadata = pageMetadata({
  title: { absolute: "Astaad Sports | English Willow Cricket Bats & Gear" },
  description:
    "English willow, Kashmir willow and tennis cricket bats, built to your weight, profile and handle. Plus pads, gloves, helmets and kitbags, delivered across India.",
  path: "/",
});

/** The home row shows the latest this many; /reviews has them all. */
const HOME_REVIEWS = 30;

/** "On sale now" shows the biggest savings, this many; /offers has them all. */
const HOME_ON_SALE = 8;

export default async function Home() {
  const [catalogue, reviews, settings] = await Promise.all([
    getStoreCatalogue(),
    getPublishedReviews(),
    getStoreSettings(),
  ]);
  const englishWillow = batsInSubcategory(catalogue, "english-willow");
  const builder = builderBat(catalogue);
  const bestsellers = bestsellerTiles(catalogue);
  const sale = onSale(catalogue)
    .slice(0, HOME_ON_SALE)
    .map((product) => ("categorySlug" in product ? gearTile(product) : batTile(product)));
  // The row speaks for an offer that lowers prices by itself; a coupon's products aren't cheaper yet.
  const saleOffer = catalogue.announcements.find((offer) => !offer.code);

  return (
    <>
      {storeJsonLd(settings, { base: siteUrl(), sameAs: [INSTAGRAM_URL] }).map((data) => (
        <JsonLd key={String(data["@type"])} data={data} />
      ))}
      <SiteHeader sticky />
      {/* Below md the header stays on screen, so a jump to a section stops just under it. */}
      <main className="flex-1 max-md:[&_[id]]:scroll-mt-14">
        <HomeMotion>
          <HomeHero />
          <CategoryTiles stats={categoryStats(catalogue)} />
          <div className="site-shell pb-5 empty:hidden md:pt-10 md:pb-0">
            <StoreCoupon className="max-w-none md:mx-auto md:max-w-[520px]" />
          </div>
          <TrustLine />
          {sale.length > 0 && <OnSaleRow items={sale} offer={saleOffer} />}
          <BatCollection models={batCounts(catalogue)} bats={catalogue.bats} />
          {englishWillow.length > 0 && <EnglishWillow bats={englishWillow} />}
          <Engineered />
          {builder && <HomeBatBuilder bat={builder} />}
          <SizeGuideSection />
          {bestsellers.length > 0 && <Bestsellers items={bestsellers} />}
          <CustomerReviews reviews={reviews.slice(0, HOME_REVIEWS)} summary={summariseReviews(reviews)} clip={CUSTOMER_CLIP} />
          <WatchReel />
          <InstagramFeed />
          <BrandStory />
          <Craft />
          <TrustStrip items={HOME_TRUST} className="max-md:hidden" />
          <FinalCta
            label="Shop Astaad"
            compact
            title="Ready for your"
            highlight={newYearPhase() ? "2027 innings?" : "bigger innings?"}
            primary={{ label: "Shop Astaad", href: "/shop" }}
            secondary={{ label: "Build your bat", href: "/#build" }}
            backdrop={siteImage("home/bats-on-the-rock").src}
          />
        </HomeMotion>
      </main>
      <SiteFooter />
      <MobileTabBar chatPhone={settings.supportPhone} />
    </>
  );
}
