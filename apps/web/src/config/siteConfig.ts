/**
 * Site-wide settings. Placeholders below are owner TODOs: `scripts/checkProductionConfig.ts` fails a
 * production build while any is left unfilled (except `donationUrl`, where empty simply hides the
 * "support the project" link).
 */
export interface SiteConfig {
  publisherName: string;
  /** Region shown on the About page (owner decision 2026-10-20). */
  region: string;
  /** Public contact address shown on the Contact page. */
  contactEmail: string;
  /** TODO(owner, Q4): donation destination. Empty ⇒ the support link is hidden. */
  donationUrl: string;
  /** Cloudflare Web Analytics site token (public); empty ⇒ analytics never loads. */
  analyticsToken: string;
}

export const REGION_PLACEHOLDER = "__REGION__";
export const CONTACT_EMAIL_PLACEHOLDER = "__CONTACT_EMAIL__";

export const siteConfig: SiteConfig = {
  publisherName: "learnCoreSkills",
  region: "Europe / France",
  contactEmail: "mail@learncoreskills.com",
  donationUrl: "",
  // TODO(owner): paste the token of the Cloudflare Web Analytics site (manual snippet, not automatic injection).
  analyticsToken: "",
};
