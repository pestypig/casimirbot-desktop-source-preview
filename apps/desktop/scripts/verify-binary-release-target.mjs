import path from "node:path";
import { fileURLToPath } from "node:url";

const REPOSITORY = "pestypig/casimirbot-desktop-releases";
const TAG_RULE_PATTERN = "refs/tags/desktop-v*";
const fail = (message) => { throw new Error(`[desktop-binary-release-target] ${message}`); };

export async function verifyBinaryReleaseTarget({
  repository,
  releaseTag,
  token,
  fetchImpl = fetch,
}) {
  if (repository !== REPOSITORY) fail("unexpected binary repository");
  if (!/^desktop-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(releaseTag ?? "")) {
    fail("invalid release tag");
  }
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "casimirbot-desktop-release",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const request = (suffix) => fetchImpl(`https://api.github.com/repos/${REPOSITORY}${suffix}`, { headers });
  const readJson = async (suffix) => {
    const response = await request(suffix);
    if (!response.ok) fail(`GitHub release-target lookup failed (${response.status})`);
    return response.json();
  };

  const repo = await readJson("");
  if (repo.visibility !== "public" || repo.default_branch !== "main") {
    fail("binary repository must be public with main as its default branch");
  }
  const rulesets = await readJson("/rulesets?targets=tag");
  if (!Array.isArray(rulesets)) fail("GitHub ruleset response is invalid");
  let protectedByRuleset = false;
  for (const summary of rulesets) {
    if (!Number.isSafeInteger(summary?.id)) continue;
    const rule = await readJson(`/rulesets/${summary.id}`);
    const refNames = rule.conditions?.ref_name;
    const ruleTypes = new Set(Array.isArray(rule.rules) ? rule.rules.map((entry) => entry.type) : []);
    if (rule.target === "tag" && rule.enforcement === "active" &&
        refNames?.include?.includes(TAG_RULE_PATTERN) &&
        Array.isArray(refNames.exclude) && refNames.exclude.length === 0 &&
        (!Array.isArray(rule.bypass_actors) || rule.bypass_actors.length === 0) &&
        ruleTypes.has("update") && ruleTypes.has("deletion")) {
      protectedByRuleset = true;
      break;
    }
  }
  if (!protectedByRuleset) {
    fail(`an active tag ruleset must block updates and deletions for ${TAG_RULE_PATTERN}`);
  }

  for (const [suffix, label] of [
    [`/git/ref/tags/${releaseTag}`, "tag"],
    [`/releases/tags/${releaseTag}`, "release"],
  ]) {
    const response = await request(suffix);
    if (response.status === 200) fail(`binary ${label} already exists`);
    if (response.status !== 404) fail(`GitHub ${label} lookup failed (${response.status})`);
  }
  return { repository, releaseTag, protectedByRuleset };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await verifyBinaryReleaseTarget({
    repository: process.env.CASIMIR_DESKTOP_BINARY_REPOSITORY,
    releaseTag: process.env.RELEASE_TAG,
    token: process.env.GITHUB_TOKEN,
  });
  console.log(`[desktop-binary-release-target] PASS repository=${result.repository} tag=${result.releaseTag} immutable_tag_rule=active`);
}
