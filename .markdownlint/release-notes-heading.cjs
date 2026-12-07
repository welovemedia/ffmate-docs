// Every version heading in the release notes needs a release date, e.g.
// "## Version 2.1.0 (2026-11-05)". Only the first version heading may have no date:
// "## Version 2.2.0" holds the entries until GitHub publishes that release. Never "upcoming".
"use strict";

const HEADING = /^## (?!#)(.*)$/;
const VERSION = /^Version \d+\.\d+(\.\d+)? \((\d{4})-(\d{2})-(\d{2})\)$/;
const UNRELEASED = /^Version \d+\.\d+\.\d+$/;

const isRealDate = (dd, mm, yyyy) => {
  const d = new Date(Date.UTC(+yyyy, +mm - 1, +dd));
  return d.getUTCFullYear() === +yyyy && d.getUTCMonth() === +mm - 1 && d.getUTCDate() === +dd;
};

module.exports = {
  names: ["release-notes-heading"],
  description: "Release notes version headings need a date: ## Version X.Y.Z (YYYY-MM-DD)",
  tags: ["ffmate"],
  function: (params, onError) => {
    if (!/(^|[\\/])release-notes\.md$/.test(params.name)) return;
    let inFence = false;
    let seenVersion = false;
    params.lines.forEach((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
      const h = !inFence && HEADING.exec(line);
      if (!h) return;
      const title = h[1].trim();
      const first = !seenVersion;
      if (title.startsWith("Version")) seenVersion = true;
      if (first && UNRELEASED.test(title)) return;
      const m = VERSION.exec(title);
      if (!m) {
        onError({ lineNumber: i + 1, detail: 'Expected "## Version X.Y.Z (YYYY-MM-DD)"; only the first version heading may be "## Version X.Y.Z" without a date', context: line });
      } else if (m[2] && !isRealDate(m[4], m[3], m[2])) {
        onError({ lineNumber: i + 1, detail: `${m[2]}-${m[3]}-${m[4]} is not a valid YYYY-MM-DD date`, context: line });
      }
    });
  },
};
