//! The shared tasks that other repositories run through mise, one subcommand each; the
//! wrappers under tasks/ pin the release that runs them.

mod git;
mod links_commit_check;
mod program;
mod secrets_push_scan;
mod skills_size_check;
mod stream;
mod upstream_pin_check;

use std::process::ExitCode;

use clap::{Parser, Subcommand};

/// The shared tasks that other repositories run through mise; what each does and how it
/// exits is in <https://github.com/irisTa56/dotfiles/blob/main/tasks/README.md>.
#[derive(Debug, Parser)]
#[command(name = "dotfiles-tasks", disable_help_subcommand = true)]
struct Cli {
    #[command(subcommand)]
    task: Task,
}

/// One subcommand per task, named as the task with its `:` turned into `-`.
#[derive(Debug, Subcommand)]
enum Task {
    /// Check the links of the files the commit stages with lychee.
    LinksCommitCheck,
    /// Scan the commits a push is about to send for secrets with trufflehog, as a
    /// pre-push hook.
    SecretsPushScan(secrets_push_scan::Hook),
    /// Check that the body of each skill git tracks fits in what the docs say a
    /// compaction re-attaches.
    SkillsSizeCheck(skills_size_check::Request),
    /// Check whether the upstream paths this repository pins have changed on their
    /// default branches.
    UpstreamPinCheck(upstream_pin_check::Request),
}

fn main() -> ExitCode {
    // A usage error exits 2 on stderr, and --help 0 on stdout, as clap's `Error::exit`
    // does; a write it cannot make there, as to a closed pipe, is dropped.
    let outcome = match Cli::parse().task {
        Task::LinksCommitCheck => links_commit_check::Lychee::check_staged(),
        Task::SecretsPushScan(hook) => secrets_push_scan::Push::scan(&hook),
        Task::SkillsSizeCheck(request) => request.run(),
        Task::UpstreamPinCheck(request) => request.run(),
    };
    // Each task's failure is reported here, once, whatever stage it came from; what a
    // task says as its run goes on, it has said already.
    match outcome {
        Ok(()) => ExitCode::SUCCESS,
        Err(failure) => failure.report(),
    }
}
