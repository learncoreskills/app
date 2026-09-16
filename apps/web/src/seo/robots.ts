/** Always permits public content and points at the sitemap (FR-001, data-model.md `RobotsPolicy`,
 *  contracts/sitemap-robots.contract.md's robots.txt behavioral contract). */
export function buildRobotsTxt(sitemapUrl: string, disallowedPaths: string[] = []): string {
  const rules =
    disallowedPaths.length > 0
      ? disallowedPaths.map((path) => `Disallow: ${path}`).join("\n")
      : "Allow: /";

  return `User-agent: *\n${rules}\n\nSitemap: ${sitemapUrl}\n`;
}
