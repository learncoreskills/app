import process from "node:process";
import { console } from "node:console";
// Generates apps/web/src/domain/curriculum/legacyRedirects.ts (057 T023): the pre-migration
// Mathematics URLs (/mathematics/p|g1..g5/<old topic>/<old row slug>) -> the new syllabus URLs
// (/mathematics/k|g1..g6/<topic code>/<skill id + suffix>).
//
// Provenance (frozen, so the table can be regenerated identically):
//  - old rows: subject `skillsReference.ts` before the adapter rewrite (git 86ec783^) gives each
//    bullet's reference id; the app at git dfb3ac0 gives the old topic ids and merged-skill groups;
//    competencies (`frameworkSkillId` -> competency id) come from the subject's packages.
//  - new skills: `syllabus.generated.json`; an old reference row maps to the first skill (dataset
//    order) listing it in `referenceRows`.
// Usage: node scripts/generate-legacy-redirects.mjs [subjectRepo] [appRepo]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const appRepo = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, ".."));
const subjectRepo = path.resolve(process.argv[2] ?? path.join(appRepo, "..", "subjects", "mathematics"));
const git = (repo, ...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 64 << 20 });

const OLD_SUBJECT_REV = "86ec783^";
const OLD_APP_REV = "dfb3ac0";
const curriculumDir = "apps/web/src/domain/curriculum";

// --- the two helpers the old app used to build row slugs (subjectSyllabus.ts) ---
const slugify = (label) =>
  label.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
function uniqueSlugFor(label, taken) {
  const base = slugify(label) || "item";
  let candidate = base;
  let n = 2;
  while (taken.has(candidate)) candidate = `${base}-${n++}`;
  taken.add(candidate);
  return candidate;
}
const withoutPreschool = (slug) => slug.replace(/^preschool-/, "");

// --- old topics: strand code -> old topic id (topics.ts at OLD_APP_REV) ---
const oldTopicsSrc = git(appRepo, "show", `${OLD_APP_REV}:${curriculumDir}/topics.ts`);
const topicByCode = new Map();
for (const m of oldTopicsSrc.matchAll(/\{ id: "([a-z-]+)", label:[^\n]*codes: \[([^\]]*)\] \}/g)) {
  for (const code of m[2].match(/"([A-Z]+)"/g) ?? []) topicByCode.set(code.replaceAll('"', ""), m[1]);
}
const oldTopicOfRef = (ref) => topicByCode.get(ref.split(".")[1]);

// --- old merged groups (skillGroups.ts at OLD_APP_REV) ---
const groupSrc = git(appRepo, "show", `${OLD_APP_REV}:${curriculumDir}/skillGroups.ts`);
const groups = [...groupSrc.matchAll(/slug: "([^"]+)",\s*tier: "(\w+)"[\s\S]*?referenceIds: \[([^\]]*)\]/g)].map((m) => ({
  slug: m[1],
  tier: m[2],
  refs: [...m[3].matchAll(/"([^"]+)"/g)].map((r) => r[1]),
}));

// --- old bullets (label + reference id) per old tier ---
const refSrc = git(subjectRepo, "show", `${OLD_SUBJECT_REV}:src/skillsReference.ts`);
const enBlock = refSrc.slice(refSrc.indexOf("const en"), refSrc.indexOf("const fr"));
const bulletsByTier = {};
let currentTier;
for (const line of enBlock.split("\n")) {
  const tier = /^ {2}(P|G[1-6]): \[/.exec(line);
  if (tier) {
    currentTier = tier[1];
    bulletsByTier[currentTier] = [];
    continue;
  }
  const bullet = /^\s+"((?:[^"\\]|\\.)*)",\s*\/\/ ([A-Z0-9.]+)\s*$/.exec(line);
  if (bullet && currentTier) bulletsByTier[currentTier].push({ label: JSON.parse(`"${bullet[1]}"`), ref: bullet[2] });
}

// --- old competencies: frameworkSkillId -> competency id ---
const competencyByFramework = new Map();
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== "dist") scan(full);
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      const text = fs.readFileSync(full, "utf8");
      for (const chunk of text.split(/: Competency = \{/).slice(1)) {
        const id = /\bid: "([^"]+)"/.exec(chunk)?.[1];
        const fw = /frameworkSkillId: "(mathematics\.[A-Z0-9]+\.\d+)"/.exec(chunk)?.[1];
        if (id && fw) competencyByFramework.set(fw, id);
      }
    }
  }
}
scan(path.join(subjectRepo, "packages"));
scan(path.join(subjectRepo, "src"));

// --- new syllabus ---
const syllabus = JSON.parse(fs.readFileSync(path.join(subjectRepo, "src/syllabus/syllabus.generated.json"), "utf8"));
const newSlug = (skill) => {
  let suffix = slugify(skill.title);
  if (suffix.length > 48) {
    const cut = suffix.slice(0, 48);
    const hyphen = cut.lastIndexOf("-");
    suffix = hyphen > 0 ? cut.slice(0, hyphen) : cut;
  }
  const id = skill.id.toLowerCase();
  return suffix === "" ? id : `${id}-${suffix}`;
};
const skillForRef = new Map();
for (const skill of syllabus.skills) for (const ref of skill.referenceRows) if (!skillForRef.has(ref)) skillForRef.set(ref, skill);
const newPath = (skill) => `${skill.level.toLowerCase()}/${skill.topic.toLowerCase()}/${newSlug(skill)}`;

// --- rebuild the old rows exactly as the old buildMathematicsSyllabusGrade + mergeSkillGroupRows did ---
const skillRedirects = {};
const topicVotes = new Map(); // "p/numbers" -> Map(newTopicPath -> count)
const vote = (key, value) => {
  const votes = topicVotes.get(key) ?? new Map();
  votes.set(value, (votes.get(value) ?? 0) + 1);
  topicVotes.set(key, votes);
};
for (const [tier, bullets] of Object.entries(bulletsByTier)) {
  const taken = new Set();
  const emitted = new Set();
  bullets.forEach((bullet, index) => {
    const group = groups.find((g) => g.tier === tier && g.refs.includes(bullet.ref));
    const competencyId = competencyByFramework.get(`mathematics.${tier}.${index}`);
    let slug;
    if (competencyId === undefined) slug = uniqueSlugFor(bullet.label, taken);
    else {
      const last = competencyId.split(".").pop();
      taken.add(slugify(last));
      slug = last;
    }
    slug = withoutPreschool(slug);
    if (group) {
      if (emitted.has(group.slug)) return;
      emitted.add(group.slug);
      slug = group.slug;
    }
    const firstRef = group ? group.refs[0] : bullet.ref;
    const oldTopic = oldTopicOfRef(firstRef);
    const skill = skillForRef.get(firstRef) ?? (group ? group.refs.map((r) => skillForRef.get(r)).find(Boolean) : undefined);
    if (oldTopic === undefined || skill === undefined) return;
    const oldTier = tier === "P" ? "p" : tier.toLowerCase();
    const key = `${oldTier}/${oldTopic}/${slug}`;
    if (!(key in skillRedirects)) skillRedirects[key] = newPath(skill);
    vote(`${oldTier}/${oldTopic}`, `${skill.level.toLowerCase()}/${skill.topic.toLowerCase()}`);
  });
}
const topicRedirects = {};
for (const [key, votes] of topicVotes) {
  topicRedirects[key] = [...votes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
}

const sorted = (obj) => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
const body = (obj) => Object.entries(sorted(obj)).map(([k, v]) => `  "${k}": "${v}",`).join("\n");
const out = `// GENERATED by scripts/generate-legacy-redirects.mjs (057 T023) - do not edit by hand.
// Pre-migration Mathematics URLs (path after \`/<lang>/mathematics/\`) -> the new syllabus URLs.

/** \`<old grade>/<old topic>/<old row slug>\` -> \`<level>/<topic code>/<skill slug>\`. */
export const LEGACY_SKILL_REDIRECTS: Readonly<Record<string, string>> = {
${body(skillRedirects)}
};

/** \`<old grade>/<old topic>\` -> \`<level>/<topic code>\` (the new topic holding most of its rows). */
export const LEGACY_TOPIC_REDIRECTS: Readonly<Record<string, string>> = {
${body(topicRedirects)}
};
`;
fs.writeFileSync(path.join(appRepo, curriculumDir, "legacyRedirects.ts"), out);
console.log(`skills: ${Object.keys(skillRedirects).length}, topics: ${Object.keys(topicRedirects).length}, old bullets: ${Object.values(bulletsByTier).reduce((n, b) => n + b.length, 0)}, competencies: ${competencyByFramework.size}`);
