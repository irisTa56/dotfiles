//! `pr-head-why`: leads a line on the base branch to the branch commit of the pull
//! request that added it, and the checkpoints that commit carries. It runs the real git
//! against an origin and a clone of the test's own, where a pull request's head is a
//! `refs/pull/<N>/head` pushed to origin as GitHub keeps one.

use std::fs;
use std::path::Path;
use std::process::{Command, Output};

use serde_json::{Value, json};

use crate::support::{DOTFILES_LOCAL, IDENTITY, Sandbox, git, isolated};

/// A bare origin, an upstream clone that writes history into it, and a work clone the
/// command runs in, none of which the machine's git config reaches.
struct Fixture {
    sandbox: Sandbox,
}

impl Fixture {
    /// A fresh fixture named after `test`, where origin's `main` holds one commit adding
    /// `notes.txt` with the lines `one` to `five`.
    fn new(test: &str) -> Self {
        let fixture = Fixture {
            sandbox: Sandbox::new("pr-head-why", test, &[]),
        };
        fixture.git(
            fixture.root(),
            &[
                "init",
                "--quiet",
                "--bare",
                "--initial-branch=main",
                "origin.git",
            ],
        );
        fixture.git(
            fixture.root(),
            &["init", "--quiet", "--initial-branch=main", "upstream"],
        );
        fixture.upstream(&["remote", "add", "origin", "../origin.git"]);
        fixture.write("notes.txt", "one\ntwo\nthree\nfour\nfive\n");
        fixture.commit("first", &[]);
        fixture.upstream(&["push", "--quiet", "origin", "main"]);
        fixture
    }

    fn root(&self) -> &Path {
        self.sandbox.root()
    }

    /// Writes `content` to `path` in the upstream clone.
    fn write(&self, path: &str, content: &str) {
        fs::write(self.root().join("upstream").join(path), content).expect("the file is written");
    }

    /// Commits everything in the upstream clone with `subject`, each of `checkpoints`
    /// as an `Entire-Checkpoint` trailer, and returns the commit.
    fn commit(&self, subject: &str, checkpoints: &[&str]) -> String {
        self.upstream(&["add", "--all"]);
        let mut args = vec!["commit", "--quiet", "--allow-empty", "--message", subject];
        let trailers: Vec<String> = checkpoints
            .iter()
            .map(|id| format!("Entire-Checkpoint: {id}"))
            .collect();
        for trailer in &trailers {
            args.extend(["--trailer", trailer]);
        }
        self.upstream(&args);
        self.read_upstream(&["rev-parse", "HEAD"])
    }

    /// Runs git with `args` in the upstream clone.
    fn upstream(&self, args: &[&str]) {
        self.git(&self.root().join("upstream"), args);
    }

    /// What git with `args` prints in the upstream clone, its trailing newline cut.
    fn read_upstream(&self, args: &[&str]) -> String {
        let output = self
            .command(git(), &self.root().join("upstream"))
            .args(args)
            .output()
            .expect("git starts");
        assert!(output.status.success(), "git {args:?} failed");
        String::from_utf8_lossy(&output.stdout)
            .trim_end()
            .to_owned()
    }

    fn git(&self, dir: &Path, args: &[&str]) {
        let status = self
            .command(git(), dir)
            .args(args)
            .status()
            .expect("git starts");
        assert!(status.success(), "git {args:?} failed");
    }

    /// Opens pull request `number` from `main` and squash-merges it, as
    /// [`Fixture::open`] and [`Fixture::merge`] do. Returns the branch commits.
    fn squash_merge(&self, number: u32, commits: &[(&str, &str)]) -> Vec<String> {
        let branch = self.open(number, commits);
        self.merge(number, commits);
        branch
    }

    /// Opens pull request `number` from `main` on the branch `topic`, with a branch
    /// commit for each of `commits`, a content of `notes.txt` and the checkpoint the
    /// commit carries, and pushes its head to `refs/pull/<number>/head`. Leaves `main`
    /// checked out, and returns the branch commits.
    fn open(&self, number: u32, commits: &[(&str, &str)]) -> Vec<String> {
        self.open_on("notes.txt", number, commits)
    }

    /// Opens pull request `number` as [`Fixture::open`] does, with each of `commits`
    /// writing `path` rather than `notes.txt`.
    fn open_on(&self, path: &str, number: u32, commits: &[(&str, &str)]) -> Vec<String> {
        self.upstream(&["switch", "--quiet", "--create", "topic"]);
        let branch = commits
            .iter()
            .map(|(content, checkpoint)| {
                self.write(path, content);
                self.commit("wip", &[checkpoint])
            })
            .collect();
        let head = format!("HEAD:refs/pull/{number}/head");
        self.upstream(&["push", "--quiet", "origin", &head]);
        self.upstream(&["switch", "--quiet", "main"]);
        branch
    }

    /// Squash-merges `topic` into `main` as pull request `number`, with the checkpoint
    /// of each of `commits` as a trailer, as `squash-merge` does, deletes `topic`, and
    /// pushes `main`.
    fn merge(&self, number: u32, commits: &[(&str, &str)]) {
        self.stage_squash();
        self.commit_squash(number, commits);
    }

    /// Stages the squash of `topic` onto `main`.
    fn stage_squash(&self) {
        let status = self
            .command(git(), &self.root().join("upstream"))
            .args(["merge", "--quiet", "--squash", "topic"])
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .status()
            .expect("git starts");
        assert!(status.success(), "git merge --squash failed");
    }

    /// Commits what is staged as the squash of pull request `number`, with the
    /// checkpoint of each of `commits` as a trailer, deletes `topic`, and pushes `main`.
    fn commit_squash(&self, number: u32, commits: &[(&str, &str)]) {
        let checkpoints: Vec<&str> = commits.iter().map(|(_, checkpoint)| *checkpoint).collect();
        self.commit(&format!("feat: topic (#{number})"), &checkpoints);
        self.upstream(&["branch", "--quiet", "-D", "topic"]);
        self.upstream(&["push", "--quiet", "origin", "main"]);
    }

    /// Clones origin into the work clone, once the history is written.
    fn clone(&self) {
        self.git(self.root(), &["clone", "--quiet", "origin.git", "work"]);
    }

    /// `program` run in `dir` with the machine's git config left unread and a fixed
    /// committer.
    fn command(&self, program: impl AsRef<std::ffi::OsStr>, dir: &Path) -> Command {
        let mut command = isolated(program, dir, self.root());
        command.envs(IDENTITY);
        command
    }

    /// Runs `pr-head-why` with `args` in the work clone.
    fn run(&self, args: &[&str]) -> Output {
        self.run_in("", args)
    }

    /// Runs `pr-head-why` with `args` in `dir` of the work clone.
    fn run_in(&self, dir: &str, args: &[&str]) -> Output {
        self.command(DOTFILES_LOCAL, &self.root().join("work").join(dir))
            .arg("pr-head-why")
            .args(args)
            .output()
            .expect("dotfiles-local starts")
    }
}

/// The JSON objects `output` printed, one a line.
fn reports(output: &Output) -> Vec<Value> {
    assert!(
        output.status.success(),
        "pr-head-why failed: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    String::from_utf8_lossy(&output.stdout)
        .lines()
        .map(|line| serde_json::from_str(line).expect("each line is a JSON object"))
        .collect()
}

#[test]
fn a_line_from_a_commit_of_no_pull_request_is_led_to_that_commit() {
    let fixture = Fixture::new("no_pull_request");
    fixture.write("notes.txt", "one\nTWO\nthree\nfour\nfive\n");
    let commit = fixture.commit("fix: direct push", &["aaa111"]);
    fixture.upstream(&["push", "--quiet", "origin", "main"]);
    fixture.clone();

    let output = fixture.run(&["notes.txt:2"]);

    assert_eq!(
        reports(&output),
        [json!({
            "target": "notes.txt:2",
            "commit": commit,
            "checkpoints": ["aaa111"],
            "result": "the commit's subject names no pull request",
        })],
        "the report names the blamed commit and its checkpoints"
    );
}

#[test]
fn a_line_from_a_squash_merge_is_led_to_the_branch_commit_that_added_it() {
    let fixture = Fixture::new("squash_merge");
    let branch = fixture.squash_merge(
        7,
        &[
            ("one\nTWO\nthree\nfour\nfive\n", "aaa111"),
            ("one\nTWO\nthree\nFOUR\nfive\n", "bbb222"),
        ],
    );
    fixture.clone();
    let squash = fixture.read_upstream(&["rev-parse", "main"]);

    let output = fixture.run(&["notes.txt:4"]);

    assert_eq!(
        reports(&output),
        [json!({
            "target": "notes.txt:4",
            "commit": squash,
            "pr": 7,
            "head": branch[1],
            "head_line": 4,
            "branch_commit": branch[1],
            "checkpoints": ["bbb222"],
        })],
        "the report leads past the squash commit to the second branch commit"
    );
}

#[test]
fn a_line_is_found_at_the_head_where_main_moved_its_number() {
    let fixture = Fixture::new("line_moved");
    let commits = [("one\ntwo\nthree\nFOUR\nfive\n", "aaa111")];
    let branch = fixture.open(7, &commits);
    fixture.write("notes.txt", "zero\none\ntwo\nthree\nfour\nfive\n");
    fixture.commit("feat: zero (#6)", &["ccc333"]);
    fixture.merge(7, &commits);
    fixture.clone();

    let output = fixture.run(&["notes.txt:5"]);

    assert_eq!(
        reports(&output)[0]["head_line"],
        4,
        "the line is found where the head has it, though main put a line above it"
    );
    assert_eq!(
        reports(&output)[0]["branch_commit"],
        branch[0],
        "the line is blamed on the branch commit that added it"
    );
}

#[test]
fn a_line_the_squash_changed_from_the_head_is_reported_as_not_there() {
    let fixture = Fixture::new("not_at_head");
    let commits = [("one\ntwo\nthree\nFOUR\nfive\n", "aaa111")];
    fixture.open(7, &commits);
    fixture.stage_squash();
    fixture.write("notes.txt", "one\ntwo\nthree\nFour\nfive\n");
    fixture.commit_squash(7, &commits);
    fixture.clone();

    let output = fixture.run(&["notes.txt:4"]);

    let report = &reports(&output)[0];
    assert_eq!(
        report["result"], "the line is not at the pull request's head",
        "the report says the head lacks the line"
    );
    assert!(
        report.get("branch_commit").is_none(),
        "the report names no branch commit"
    );
    assert_eq!(
        report["checkpoints"],
        json!(["aaa111"]),
        "the report gives the squash commit's checkpoints, the last commit it reached"
    );
}

#[test]
fn a_path_is_read_relative_to_a_subdirectory_it_runs_in() {
    let fixture = Fixture::new("subdirectory");
    fs::create_dir(fixture.root().join("upstream/sub")).expect("the directory is created");
    fixture.write("sub/more.txt", "a\nb\n");
    fixture.commit("feat: more (#5)", &[]);
    fixture.upstream(&["push", "--quiet", "origin", "main"]);
    let branch = fixture.open_on("sub/more.txt", 7, &[("a\nB\n", "aaa111")]);
    fixture.merge(7, &[("", "aaa111")]);
    fixture.clone();

    let output = fixture.run_in("sub", &["more.txt:2"]);

    assert_eq!(
        reports(&output)[0]["branch_commit"],
        branch[0],
        "the line is blamed at the head from the repository's root"
    );
}

#[test]
fn a_line_is_blamed_from_the_revision_given() {
    let fixture = Fixture::new("revision");
    let branch = fixture.squash_merge(7, &[("one\ntwo\nthree\nFOUR\nfive\n", "aaa111")]);
    fixture.write("notes.txt", "one\ntwo\nthree\nFour\nfive\n");
    let reword = fixture.commit("docs: reword four", &["bbb222"]);
    fixture.upstream(&["push", "--quiet", "origin", "main"]);
    fixture.clone();

    let output = fixture.run(&["--rev", &format!("{reword}^"), "notes.txt:4"]);

    assert_eq!(
        reports(&output)[0]["branch_commit"],
        branch[0],
        "the line is blamed from the reword's parent, past the reword to the pull request"
    );
}
