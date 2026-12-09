//! Holding back the move of a pin whose tip names a release GitHub has not published yet.
//!
//! A commit that merges a release moves the line naming it before the release is built
//! and published, so a pin moved to that commit fails every install of the release until
//! then, and a "not found" a CDN keeps can outlast the publication. A later run moves the
//! pin once GitHub answers for the release.

use std::sync::LazyLock;

use regex::Regex;

use super::{Differing, FailLine, Move, Release, ReleaseLookup, Scratch, Status};

/// What ends the line that names the release a file installs, which release-please moves.
const RELEASE_MARK: &str = "x-release-please-version";

/// A mise tool from GitHub's releases, `github:<owner>/<name>[<options>]@<version>`.
static GITHUB_TOOL: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"github:([\w.-]+/[\w.-]+)(?:\[([^\]]*)\])?@([\w.+-]+)")
        .expect("GITHUB_TOOL is a valid pattern")
});

impl Release {
    /// The release `line` names, where it spells a mise tool from GitHub's releases whose
    /// `version_prefix` says how its tag is spelled.
    fn named_by(line: &str) -> Option<Self> {
        let tool = GITHUB_TOOL.captures(line)?;
        let prefix = tool
            .get(2)?
            .as_str()
            .split(',')
            .find_map(|option| option.trim().strip_prefix("version_prefix="))?;
        Some(Release {
            repository: tool[1].to_owned(),
            tag: format!("{prefix}{}", &tool[3]),
        })
    }
}

impl Differing<'_> {
    /// The pins whose tips name only releases GitHub has published, with the worst
    /// outcome of the rest: each of those is held back, and says why.
    pub(super) fn published(self, scratch: &Scratch) -> (Status, Self) {
        let lookup = ReleaseLookup::from_env();
        let mut status = Status::Ok;
        let mut ready = Vec::new();
        for pin_move in self.0 {
            let held = scratch.holding_back(&pin_move, &lookup);
            status = status.max(held);
            if held == Status::Ok {
                ready.push(pin_move);
            }
        }
        (status, Differing(ready))
    }
}

impl Scratch {
    /// `Ok` where every release the move brings is published: one named, at the tip, in
    /// a file under the pin's path that the move changes, since a line naming a release
    /// changes only with its file. Otherwise why the move waits: `Differs` for a release
    /// GitHub does not show as published, `Unknown` where it could not tell.
    fn holding_back(&self, pin_move: &Move<'_>, lookup: &ReleaseLookup) -> Status {
        let Move { pin, tip } = pin_move;
        let place = format!("{}//{} at {tip}", pin.url, pin.path);
        let changed = self.changed_lines_holding([&pin.commit, tip], &pin.path, RELEASE_MARK);
        let lines = match changed {
            Ok(lines) => lines,
            Err(run) => {
                FailLine(&format!(
                    "could not read the releases {place} names; a bump leaves this pin where it is"
                ))
                .report_git(&run);
                return Status::Unknown;
            }
        };
        let mut releases: Vec<Release> = Vec::new();
        for release in lines.iter().filter_map(|line| Release::named_by(line)) {
            if !releases.contains(&release) {
                releases.push(release);
            }
        }
        for release in &releases {
            let Release { repository, tag } = release;
            match lookup.published(self.dir(), release) {
                Ok(true) => {}
                Ok(false) => {
                    FailLine(&format!(
                        "{place} names the release {tag} of {repository}, which GitHub does not show as published; a bump leaves this pin where it is"
                    ))
                    .report();
                    return Status::Differs;
                }
                Err(reason) => {
                    FailLine(&format!(
                        "could not tell whether GitHub has published the release {tag} of {repository}, which {place} names: {reason}; a bump leaves this pin where it is"
                    ))
                    .report();
                    return Status::Unknown;
                }
            }
        }
        Status::Ok
    }
}
