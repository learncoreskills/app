/**
 * Production build guard (058-adsense-compliance, contracts/live-site-checks.md "Build guards").
 * Run as `node --experimental-strip-types scripts/checkProductionConfig.ts` at the start of the
 * production build; exits non-zero while `siteConfig` still has owner placeholders or an enabled
 * ad setup without a publisher id. The pure `checkProductionConfig` is what the tests exercise.
 */
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface ConfigShape {
  adsEnabled: boolean;
  region: string;
  contactEmail: string;
  adClient: string;
  donationUrl?: string;
}

// Duplicated from src/config/siteConfig.ts: Node's type stripping can't follow that module's
// extensionless-style imports, and these two strings are the contract between the files.
const REGION_PLACEHOLDER = "__REGION__";
const CONTACT_EMAIL_PLACEHOLDER = "__CONTACT_EMAIL__";

const SAMPLE_VALUE = /sample|example\.(com|org|net)|placeholder/i;
const OWNER_FIELDS = ["region", "contactEmail", "donationUrl"] as const;

/** Flags owner fields whose line in siteConfig.ts is still annotated `SAMPLE` (T005). */
export function findSampleMarkers(source: string): string[] {
  const problems: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    const field = OWNER_FIELDS.find((f) => new RegExp(`^\\s*${f}\\s*:`).test(line));
    if (field && /\bSAMPLE\b/.test(line)) problems.push(`siteConfig.${field} is still a SAMPLE value`);
  }
  return problems;
}

export function checkProductionConfig(config: ConfigShape): string[] {
  const problems: string[] = [];
  if (config.region === REGION_PLACEHOLDER) problems.push("siteConfig.region is still the placeholder");
  if (config.contactEmail === CONTACT_EMAIL_PLACEHOLDER) {
    problems.push("siteConfig.contactEmail is still the placeholder");
  }
  if (config.adsEnabled && !config.adClient) problems.push("siteConfig.adsEnabled is true but adClient is unset");
  for (const field of OWNER_FIELDS) {
    const value = config[field];
    if (value && SAMPLE_VALUE.test(value)) problems.push(`siteConfig.${field} looks like a sample value`);
  }
  return problems;
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const modulePath = resolve(here, "../src/config/siteConfig.ts");
  const { siteConfig } = (await import(pathToFileURL(modulePath).href)) as { siteConfig: ConfigShape };
  const { readFileSync } = await import("node:fs");
  const problems = [
    ...checkProductionConfig(siteConfig),
    ...findSampleMarkers(readFileSync(modulePath, "utf8")),
  ];
  if (problems.length > 0) {
    console.error(`Production config check failed:\n - ${problems.join("\n - ")}`);
    process.exit(1);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
