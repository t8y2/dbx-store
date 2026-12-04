// Regression tests for scripts/release-notes.mjs: a candidate must not carry
// the release notes of an older version just because the upstream
// .dbx-store.json was never updated.
import assert from "node:assert/strict";
import test from "node:test";

import { candidateReleaseNotes, dirtyArtifactWarnings, githubReleaseNotes } from "../scripts/release-notes.mjs";

const stale = "SSL mode for cloud servers; database list fallback.";

test("stale upstream notes fall back to the GitHub release body", () => {
  assert.equal(
    candidateReleaseNotes({ metadataNotes: stale, listedNotes: `  ${stale}  `, releaseBody: "## Changes\r\n- fix backup button\r\n" }),
    "## Changes\n- fix backup button",
  );
});

test("missing upstream notes use the GitHub release body", () => {
  assert.equal(candidateReleaseNotes({ metadataNotes: undefined, listedNotes: stale, releaseBody: "fix" }), "fix");
  assert.equal(candidateReleaseNotes({ metadataNotes: "   ", listedNotes: stale, releaseBody: "fix" }), "fix");
});

test("upstream notes that were updated for this release are kept", () => {
  assert.equal(
    candidateReleaseNotes({ metadataNotes: "New: share links.", listedNotes: stale, releaseBody: "## Changes\n- share links" }),
    "New: share links.",
  );
});

test("upstream notes are kept when there is no usable release body", () => {
  assert.equal(candidateReleaseNotes({ metadataNotes: stale, listedNotes: stale, releaseBody: "" }), stale);
  assert.equal(candidateReleaseNotes({ metadataNotes: stale, listedNotes: stale }), stale);
  assert.equal(candidateReleaseNotes({ metadataNotes: undefined, listedNotes: stale }), undefined);
});

test("a new plugin keeps its own notes because nothing is listed yet", () => {
  assert.equal(candidateReleaseNotes({ metadataNotes: "Initial release.", listedNotes: undefined, releaseBody: "v1" }), "Initial release.");
  assert.equal(
    candidateReleaseNotes({ metadataNotes: "Initial release.", listedNotes: { version: "1.0.0", releaseNotes: "Initial release." }, releaseBody: "v1" }),
    "Initial release.",
    "listed notes must be a string",
  );
});

test("GitHub bodies are normalised and bounded", () => {
  assert.equal(githubReleaseNotes("a  \r\nb\r\n\n"), "a\nb");
  assert.equal(githubReleaseNotes(null), "");
  const long = githubReleaseNotes("x".repeat(20_000));
  assert.ok(long.length < 20_000 && long.endsWith("…"), "oversized bodies are truncated");
});

test("artifacts built from a dirty working tree are reported once per target", () => {
  const release = {
    artifacts: [
      { target: "universal" },
      { target: "darwin-arm64", source: { revision: "a".repeat(40), dirty: false } },
      { target: "windows-x64", source: { revision: "b".repeat(40), dirty: true } },
      { target: "linux-x64", source: { revision: "c".repeat(40), dirty: true } },
    ],
  };
  assert.deepEqual(dirtyArtifactWarnings(release, "example/plugin", "v1.2.0"), [
    `::warning::example/plugin@v1.2.0 target windows-x64 was built from a dirty working tree (revision ${"b".repeat(40)}); the published bytes may not match any commit`,
    `::warning::example/plugin@v1.2.0 target linux-x64 was built from a dirty working tree (revision ${"c".repeat(40)}); the published bytes may not match any commit`,
  ]);
  assert.deepEqual(dirtyArtifactWarnings({ artifacts: [{ target: "universal" }] }, "example/plugin", "v1"), []);
  assert.deepEqual(dirtyArtifactWarnings(undefined, "example/plugin", "v1"), []);
});
