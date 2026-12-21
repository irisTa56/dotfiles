//! `pr-head-why`: leads a line on the checked-out branch, or at a revision, to the
//! branch commit of the pull request that added it, and the `Entire-Checkpoint`
//! trailers that commit carries.

use std::io::{self, Write};
use std::str::FromStr;

use clap::Args;
use dotfiles_shared::Failure;
use serde::Serialize;
use similar::{DiffOp, TextDiff};

use crate::failure;
use crate::git::read;

/// Lead each line to the pull request commit that added it, and that commit's checkpoints.
///
/// For each `<path>:<line>`, it blames the line at HEAD, or at `--rev`. A squash merge
/// gathers every commit's `Entire-Checkpoint` trailer into one commit, from which
/// `entire why` on the base branch picks the first checkpoint that touched the file,
/// whichever commit added the line. So where the blamed commit's subject ends in `(#<N>)`, it fetches that pull
/// request's head from origin, finds the line there, and blames it again, which leads
/// to the branch commit that added it. It prints one JSON object a line, naming the
/// commits and the checkpoints the last of them carries.
#[derive(Debug, Args)]
pub(crate) struct Request {
    /// The revision to blame each line at, such as the parent of a commit that only
    /// reworded it; each line's number is its number there.
    #[arg(long, value_name = "REV", default_value = "HEAD")]
    rev: String,
    /// A line as `<path>:<line>`, the path relative to the working directory.
    #[arg(required = true, value_name = "PATH:LINE")]
    targets: Vec<Target>,
}

impl Request {
    /// Prints a report for each target, one JSON object a line.
    pub(crate) fn run(self) -> Result<(), Failure> {
        for target in &self.targets {
            let report = target.explain(&self.rev)?;
            report.write().map_err(|error| failure::writing(&error))?;
        }
        Ok(())
    }
}

/// A line of a file in the working tree, as given on the command line.
#[derive(Debug, Clone)]
struct Target {
    spec: String,
    path: String,
    line: u32,
}

impl FromStr for Target {
    type Err = String;

    fn from_str(spec: &str) -> Result<Self, Self::Err> {
        let (path, line) = spec
            .rsplit_once(':')
            .ok_or_else(|| format!("{spec} is not <path>:<line>"))?;
        let line = line
            .parse()
            .ok()
            .filter(|&line| line > 0)
            .ok_or_else(|| format!("{line} is not a line number"))?;
        Ok(Target {
            spec: spec.to_owned(),
            path: path.to_owned(),
            line,
        })
    }
}

impl Target {
    /// Follows the line from `rev` to the commit that added it.
    fn explain(&self, rev: &str) -> Result<Report, Failure> {
        let blame = Blame::read(".", rev, &self.path, self.line)?;
        let mut report = Report {
            target: self.spec.clone(),
            commit: blame.commit.clone(),
            ..Report::default()
        };
        let Some(pr) = pull_request(&blame.commit)? else {
            report.checkpoints = checkpoints(&blame.commit)?;
            report.result = Some("the commit's subject names no pull request");
            return Ok(report);
        };
        report.pr = Some(pr);
        let head = fetch_head(pr)?;
        let Some(head_line) = blame.head_line(&head)? else {
            report.checkpoints = checkpoints(&blame.commit)?;
            report.head = Some(head);
            report.result = Some("the line is not at the pull request's head");
            return Ok(report);
        };
        let root = read(&["rev-parse", "--show-toplevel"])?;
        let branch = Blame::read(&root, &head, &blame.path, head_line)?;
        report.checkpoints = checkpoints(&branch.commit)?;
        report.head = Some(head);
        report.head_line = Some(head_line);
        report.branch_commit = Some(branch.commit);
        Ok(report)
    }
}

/// Where `git blame` says a line came from.
#[derive(Debug)]
struct Blame {
    commit: String,
    /// The line's number in `path` at `commit`.
    line: u32,
    /// The file's path at `commit`, relative to the repository's root.
    path: String,
}

impl Blame {
    /// Blames line `line` of `path` at `rev`, the path relative to `dir`.
    fn read(dir: &str, rev: &str, path: &str, line: u32) -> Result<Self, Failure> {
        let range = format!("{line},{line}");
        let porcelain = read(&[
            "-C",
            dir,
            "blame",
            "--porcelain",
            "-L",
            &range,
            rev,
            "--",
            path,
        ])?;
        let mut header = porcelain.split_whitespace();
        let commit = header.next().unwrap_or_default().to_owned();
        let line = header
            .next()
            .and_then(|line| line.parse().ok())
            .unwrap_or_default();
        let path = porcelain
            .lines()
            .find_map(|line| line.strip_prefix("filename "))
            .unwrap_or_default()
            .to_owned();
        Ok(Blame { commit, line, path })
    }

    /// The number the line has in its file at `head`, where the diff between the file
    /// at the blamed commit and at `head` leaves the line unchanged.
    fn head_line(&self, head: &str) -> Result<Option<u32>, Failure> {
        let old = read(&["show", &format!("{}:{}", self.commit, self.path)])?;
        let new = read(&["show", &format!("{head}:{}", self.path)])?;
        let old_index = usize::try_from(self.line - 1).unwrap_or(usize::MAX);
        let mapped = TextDiff::from_lines(&old, &new)
            .ops()
            .iter()
            .find_map(|op| match *op {
                DiffOp::Equal {
                    old_index: start,
                    new_index,
                    len,
                } if (start..start + len).contains(&old_index) => {
                    u32::try_from(new_index + (old_index - start) + 1).ok()
                }
                _ => None,
            });
        Ok(mapped)
    }
}

/// The number of the pull request `commit` squash-merged, read off the `(#<N>)` that
/// ends its subject as GitHub writes it.
fn pull_request(commit: &str) -> Result<Option<u32>, Failure> {
    let subject = read(&["log", "-1", "--format=%s", commit])?;
    let number = subject
        .strip_suffix(')')
        .and_then(|rest| rest.rsplit_once("(#"))
        .and_then(|(_, number)| number.parse().ok());
    Ok(number)
}

/// Fetches pull request `pr`'s head from origin, which GitHub keeps after the branch
/// is deleted, and returns its commit.
fn fetch_head(pr: u32) -> Result<String, Failure> {
    read(&["fetch", "--quiet", "origin", &format!("pull/{pr}/head")])?;
    read(&["rev-parse", "FETCH_HEAD"])
}

/// The `Entire-Checkpoint` trailers `commit` carries, in order.
fn checkpoints(commit: &str) -> Result<Vec<String>, Failure> {
    let values = read(&[
        "log",
        "-1",
        "--format=%(trailers:key=Entire-Checkpoint,valueonly)",
        commit,
    ])?;
    Ok(values
        .lines()
        .filter(|line| !line.is_empty())
        .map(str::to_owned)
        .collect())
}

/// What the command found for one target.
#[derive(Debug, Default, Serialize)]
struct Report {
    target: String,
    /// The commit that last touched the line at the revision blamed.
    commit: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pr: Option<u32>,
    /// The pull request's head commit.
    #[serde(skip_serializing_if = "Option::is_none")]
    head: Option<String>,
    /// The line's number in the file at the pull request's head.
    #[serde(skip_serializing_if = "Option::is_none")]
    head_line: Option<u32>,
    /// The branch commit that last touched the line at the pull request's head.
    #[serde(skip_serializing_if = "Option::is_none")]
    branch_commit: Option<String>,
    /// The checkpoints of the last commit the report reached.
    checkpoints: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    result: Option<&'static str>,
}

impl Report {
    /// Writes the report to stdout as one JSON line.
    fn write(&self) -> io::Result<()> {
        let mut stdout = io::stdout().lock();
        serde_json::to_writer(&mut stdout, self)?;
        writeln!(stdout)
    }
}
