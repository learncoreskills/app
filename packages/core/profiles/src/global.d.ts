// The workspace's shared tsconfig.base.json targets ES2022 with no "DOM" lib (core packages are
// plain TypeScript, no browser/Node type assumptions). This package is the one exception that
// needs the Web Crypto API's randomUUID, available as a global in both browsers and Node 19+ —
// declared minimally here rather than pulling in the full "DOM" lib workspace-wide.
declare const crypto: {
  randomUUID(): string;
};
