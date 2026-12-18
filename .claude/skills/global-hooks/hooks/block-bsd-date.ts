import type { Block } from "./block-bash";

// A bare `date` given -v, -j, or -r and a number, options before them included,
// at the start of the command or after a separator, a space, or the opening of
// $(...) or `...`, a space being one of the ASCII ones the shell splits words on.
// The number after -r must end the word, which a space, a separator, a
// redirection or a quote does, so a file name that starts with digits, such as
// 2026-12-18.md, passes. A path such as /bin/date names its own date, and a
// quote or `|` right before the word marks an argument to another command. The
// same text after a space inside a quoted argument, such as a commit message, is
// still caught.
const BSD_FORM =
  /(?:^|[\t\n\v\f\r ;&(`])date +(?:-[a-zA-Z]+ +)*-(?:[vj]|r *[0-9]+(?![^\t\n\v\f\r ;&|()<>`'"]))/;

// What Claude is told when the call is blocked.
const BLOCKED = `\
Blocked: date on PATH here is GNU date, which has no -v or -j and reads -r's
argument as a file, so the call fails, and inside $(...) only its empty stdout
reaches the next command. Write \`date -d '-7 days' ...\`,
\`date -d '+5 minutes' ...\` or \`date -d @1700000000 ...\` instead; on macOS,
/bin/date is BSD date. Where the command only quotes the form in text, such as
a commit message, reword that text.
`;

// Blocks BSD's `date -v`, `date -j` and `date -r <seconds>` where the date on
// PATH is GNU date. GNU date has no -v or -j, and its -r takes a file whose
// mtime it prints, so each call exits 1 with its message on stderr. Inside
// $(...) the substitution then yields an empty string, which the next command
// takes as its argument; where stderr goes to a file, nothing on screen shows
// the failure. A fallback such as `date -v-7d 2>/dev/null || date -d ...` is
// blocked as well, since with GNU date first on PATH its BSD half never works.
// Where date is BSD date the forms are the right ones, so the hook passes
// everything there.
export const blockBsdDate: Block = {
  name: "block-bsd-date",
  matches: (command) => BSD_FORM.test(command),
  reason: BLOCKED,
  gnu: "date",
};
