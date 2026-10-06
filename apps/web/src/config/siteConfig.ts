/**
 * Site-wide settings for the AdSense-compliance feature (058-adsense-compliance). Placeholders
 * below are owner TODOs: `scripts/checkProductionConfig.ts` fails a production build while any is
 * left unfilled (except `donationUrl`, where empty simply hides the house banner).
 */
export interface SiteConfig {
  /** Kill-switch: false ⇒ no ad script is ever injected and no ad slot renders. */
  adsEnabled: boolean;
  publisherName: string;
  /** TODO(owner, Q2): country/region shown on the About page. */
  region: string;
  /** TODO(owner, Q2): public contact address shown on the Contact page. */
  contactEmail: string;
  /** TODO(owner, Q4): donation destination. Empty ⇒ the house banner is hidden. */
  donationUrl: string;
  adClient: string;
  adSlot: string;
  /** Google Tag Manager container; empty ⇒ analytics never loads. */
  gtmId: string;
}

export const REGION_PLACEHOLDER = "__REGION__";
export const CONTACT_EMAIL_PLACEHOLDER = "__CONTACT_EMAIL__";

export const siteConfig: SiteConfig = {
  adsEnabled: false, // TEMP: false while the ad navigation guard hard-reloads on starting an activity; set true before deploy
  publisherName: "learnCoreSkills",
  region: "Canada", // SAMPLE — replace with the real region
  contactEmail: "mail@learncoreskills.com", // SAMPLE — replace with the real contact address
  donationUrl: "",
  adClient: "ca-pub-2503112416832365",
  adSlot: "9683901947",
  gtmId: "GTM-KFT8QMSL",
};
