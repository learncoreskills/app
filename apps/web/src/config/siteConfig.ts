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
  /** 099 US6: stays false until the owner records the legal review (ADR-0010, FR-020) and sets up the service. */
  communityEnabled: boolean;
  /** Temporary owner tools under /admin (delete friends). Set to false to turn them off. */
  adminEnabled: boolean;
}

export const REGION_PLACEHOLDER = "__REGION__";
export const CONTACT_EMAIL_PLACEHOLDER = "__CONTACT_EMAIL__";

export const siteConfig: SiteConfig = {
  publisherName: "Imki",
  region: "Europe / France",
  contactEmail: "mail@imki.org",
  donationUrl: "",
  // Public token of the Cloudflare Web Analytics site (manual snippet, never automatic injection).
  analyticsToken: "5680eefd111644948272f3fdbf983bd2",
  communityEnabled: false,
  adminEnabled: true,
};
