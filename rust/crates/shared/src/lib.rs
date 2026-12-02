//! Code meant for both dotfiles-tasks and dotfiles-local, and nothing only one of them
//! needs.

// The lints BeautifulRust's `lints/lints.toml` marks as fitting a library and that the
// workspace leaves off for its two binaries; the rest of that file's library lints are
// on for the whole workspace already. See the lints in ../../Cargo.toml.
#![warn(missing_docs, clippy::exhaustive_enums)]

mod failure;

pub use failure::Failure;
