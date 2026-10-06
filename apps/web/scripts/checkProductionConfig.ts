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
}

// Duplicated from src/config/siteConfig.ts: Node's type stripping can't follow that module's
// extensionless-style imports, and these two strings are the contract between the files.
const REGION_PLACEHOLDER = "__REGION__";
const CONTACT_EMAIL_PLACEHOLDER = "__CONTACT_EMAIL__";

export function checkProductionConfig(config: ConfigShape): string[] {
  const problems: string[] = [];
  if (config.region === REGION_PLACEHOLDER) problems.push("siteConfig.region is still the placeholder");
  if (config.contactEmail === CONTACT_EMAIL_PLACEHOLDER) {
    problems.push("siteConfig.contactEmail is still the placeholder");
  }
  if (config.adsEnabled && !config.adClient) problems.push("siteConfig.adsEnabled is true but adClient is unset");
  return problems;
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const modulePath = resolve(here, "../src/config/siteConfig.ts");
  const { siteConfig } = (await import(pathToFileURL(modulePath).href)) as { siteConfig: ConfigShape };
  const problems = checkProductionConfig(siteConfig);
  if (problems.length > 0) {
    console.error(`Production config check failed:\n - ${problems.join("\n - ")}`);
    process.exit(1);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
