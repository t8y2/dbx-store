// Release-note selection for catalog candidates.
//
// Upstream .dbx-store.json files are hand-maintained and routinely keep the
// notes of an older release, which the sync then copied verbatim under the new
// version. Notes that describe another version are worse than none, so a stale
// or missing note falls back to the GitHub release body of that tag.
const MAX_GITHUB_RELEASE_NOTES_LENGTH = 16_000;

// GitHub bodies usually carry CRLF line endings and trailing spaces.
export function githubReleaseNotes(body) {
  if (typeof body !== "string") return "";
  let text = body
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
  if (text.length > MAX_GITHUB_RELEASE_NOTES_LENGTH) text = `${text.slice(0, MAX_GITHUB_RELEASE_NOTES_LENGTH).trimEnd()}\n\n…`;
  return text;
}

// `listedNotes` are the notes of the version currently listed in the store.
export function candidateReleaseNotes({ metadataNotes, listedNotes, releaseBody }) {
  const body = githubReleaseNotes(releaseBody);
  const notes = typeof metadataNotes === "string" ? metadataNotes.trim() : "";
  const listed = typeof listedNotes === "string" ? listedNotes.trim() : "";
  if (body && (!notes || (listed && notes === listed))) return body;
  return metadataNotes;
}

// Provenance written by plugin-cli 0.1.11+ in each artifact's `source` block.
export function dirtyArtifactWarnings(release, repository, tag) {
  const warnings = [];
  for (const artifact of release?.artifacts ?? []) {
    if (artifact?.source?.dirty !== true) continue;
    warnings.push(
      `::warning::${repository}@${tag} target ${artifact.target} was built from a dirty working tree (revision ${artifact.source.revision}); the published bytes may not match any commit`,
    );
  }
  return warnings;
}
