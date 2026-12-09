//! Runs with `--bump` over a pin whose path, at the tip, names the release of a tool it
//! installs: the move waits until GitHub has published that release.

use super::{BUMP, Runner};
use crate::support::checkout::Checkout;
use crate::support::github::GitHubApi;
use crate::support::origin::Origin;
use crate::support::upstream::Upstream;

/// The line a wrapper spells the release it installs with, at `version`.
fn release_line(version: &str) -> String {
    format!(
        "tool='github:o/tools[version_prefix=tools-v,bin=tools]@{version}' # x-release-please-version\n"
    )
}

/// An upstream whose `tasks` moves from release 1.0.0 to 1.1.0, a checkout that pins
/// `tasks` at the first commit, and what the checkout's file holds.
fn pinned_before_a_release() -> (Upstream, Checkout, String) {
    let first = release_line("1.0.0");
    let second = release_line("1.1.0");
    let up = Upstream::new(&[
        &[("tasks/run.sh", Some(first.as_str()))],
        &[("tasks/run.sh", Some(second.as_str()))],
    ]);
    let pinned = format!("# {}\n", up.marker("tasks", 0));
    let checkout = Checkout::new(&[("mise.toml", &pinned)]);
    (up, checkout, pinned)
}

// A pin moved to a commit whose release is not yet published fails every install of it
// until it is, so the move waits for a later run.
#[test]
fn leaves_a_pin_whose_tip_names_a_release_not_yet_published() {
    let (up, checkout, pinned) = pinned_before_a_release();
    let api = GitHubApi::answering(404, r#"{"message":"Not Found"}"#);
    Runner::Local
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(
            1,
            &[&format!(
                "[fail] {}//tasks at {} names the release tools-v1.1.0 of o/tools, which GitHub does not show as published; a bump leaves this pin where it is\n",
                up.url(),
                up.commit(1)
            )],
        );
    assert_eq!(checkout.read("mise.toml"), pinned.as_bytes());
    let requests = api.requests();
    let [request] = &requests[..] else {
        panic!("one request, not {requests:?}");
    };
    assert_eq!(request.method, "GET");
    assert_eq!(request.path, "/repos/o/tools/releases/tags/tools-v1.1.0");
}

// Once GitHub answers for the release, the move goes ahead as for any other pin.
#[test]
fn moves_a_pin_whose_tip_names_a_published_release() {
    let (up, checkout, _) = pinned_before_a_release();
    let api = GitHubApi::answering(200, r#"{"tag_name":"tools-v1.1.0"}"#);
    Runner::Local
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(1, &[&format!("moved the pin of {}//tasks", up.url())]);
    assert_eq!(
        checkout.read("mise.toml"),
        format!("# {}\n", up.marker("tasks", 1)).as_bytes()
    );
}

// Under GitHub Actions a held move pushes no branch, so the next run, finding none, opens
// the pull request afresh; the question goes on the job's token.
#[test]
fn under_github_actions_pushes_nothing_for_a_pin_whose_release_is_not_yet_published() {
    let (up, _, _) = pinned_before_a_release();
    let origin = Origin::with_main(&[("mise.toml", &format!("# {}\n", up.marker("tasks", 0)))]);
    let checkout = Checkout::clone_of(&origin);
    let api = GitHubApi::answering(404, r#"{"message":"Not Found"}"#);
    Runner::GitHubActions
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(1, &["which GitHub does not show as published"]);
    assert_eq!(origin.commit(BUMP), None);
    let requests = api.requests();
    let [request] = &requests[..] else {
        panic!("one request, not {requests:?}");
    };
    assert_eq!(request.method, "GET");
    assert_eq!(request.authorization.as_deref(), Some("Bearer t0ken"));
}

// An answer other than found or not found says nothing of the release, so the run cannot
// tell, and the pin stays until one that can.
#[test]
fn fails_as_unable_to_tell_and_leaves_the_pin_where_github_gives_no_answer_on_the_release() {
    let (up, checkout, pinned) = pinned_before_a_release();
    let api = GitHubApi::answering(500, r#"{"message":"Server Error"}"#);
    Runner::Local
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(
            2,
            &[&format!(
                "[fail] could not tell whether GitHub has published the release tools-v1.1.0 of o/tools, which {}//tasks at {} names: GitHub answered HTTP 500; a bump leaves this pin where it is\n",
                up.url(),
                up.commit(1)
            )],
        );
    assert_eq!(checkout.read("mise.toml"), pinned.as_bytes());
}

// A tool spelled without a version_prefix gives no tag to ask about, so its line holds
// nothing back.
#[test]
fn moves_a_pin_whose_tip_spells_a_tool_without_a_version_prefix_unasked() {
    let first = "tool='github:o/tools@1.0.0' # x-release-please-version\n";
    let second = "tool='github:o/tools@1.1.0' # x-release-please-version\n";
    let up = Upstream::new(&[
        &[("tasks/run.sh", Some(first))],
        &[("tasks/run.sh", Some(second))],
    ]);
    let checkout = Checkout::new(&[("mise.toml", &format!("# {}\n", up.marker("tasks", 0)))]);
    let api = GitHubApi::answering(404, r#"{"message":"Not Found"}"#);
    Runner::Local
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(1, &[&format!("moved the pin of {}//tasks", up.url())]);
    assert_eq!(
        checkout.read("mise.toml"),
        format!("# {}\n", up.marker("tasks", 1)).as_bytes()
    );
    assert!(api.requests().is_empty(), "{:?}", api.requests());
}

// Holding one pin back is no reason to hold another: the pin whose path names no
// release moves in the same run.
#[test]
fn moves_another_pin_beside_one_held_for_its_release() {
    let (held, _, _) = pinned_before_a_release();
    let lints = Upstream::changing_lints(2);
    let pinned = format!(
        "# {}\n# {}\n",
        held.marker("tasks", 0),
        lints.marker("lints", 0)
    );
    let checkout = Checkout::new(&[("mise.toml", &pinned)]);
    let api = GitHubApi::answering(404, r#"{"message":"Not Found"}"#);
    Runner::Local
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run()
        .expect(1, &["which GitHub does not show as published"]);
    assert_eq!(
        checkout.read("mise.toml"),
        format!(
            "# {}\n# {}\n",
            held.marker("tasks", 0),
            lints.marker("lints", 1)
        )
        .as_bytes()
    );
}

// Under GitHub Actions the move starts from the pin origin's default branch spells, which
// may be older than the checkout's, so the release the tip names is asked about whatever
// the checkout's pin already brought.
#[test]
fn under_github_actions_holds_the_pin_origin_has_where_the_move_brings_an_unpublished_release() {
    let first = release_line("1.0.0");
    let second = release_line("1.1.0");
    let up = Upstream::new(&[
        &[
            ("tasks/run.sh", Some(first.as_str())),
            ("tasks/a", Some("a")),
        ],
        &[("tasks/run.sh", Some(second.as_str()))],
        &[("tasks/a", Some("b"))],
    ]);
    let origin = Origin::with_main(&[("mise.toml", &format!("# {}\n", up.marker("tasks", 0)))]);
    // The stand-in answers the pull request's request with its 404 too, after which the run
    // deletes the branch; refusing that keeps what the run pushed to be seen.
    origin.refuse_deleting(BUMP);
    let checkout = Checkout::clone_of(&origin);
    checkout.write("mise.toml", format!("# {}\n", up.marker("tasks", 1)));
    checkout.git(&["add", "-A"]);
    let api = GitHubApi::answering(404, r#"{"message":"Not Found"}"#);
    let run = Runner::GitHubActions
        .bump(&checkout)
        .env("GITHUB_API_URL", api.url())
        .run();
    let pushed = origin.show(&format!("{BUMP}:mise.toml"));
    assert_eq!(
        pushed,
        None,
        "pushed to {BUMP}: {:?}",
        pushed.as_deref().map(String::from_utf8_lossy)
    );
    assert_eq!(origin.commit(BUMP), None);
    run.expect(1, &["which GitHub does not show as published"]);
}
