import type { On, ToolCheckResult } from "claude-code";
import { describe, expect, test } from "claude-code/testing";

// What Claude is told when the call is blocked.
const BLOCKED = `\
Blocked: date on PATH here is GNU date, which has no -v or -j and reads -r's
argument as a file, so the call fails, and inside $(...) only its empty stdout
reaches the next command. Write \`date -d '-7 days' ...\`,
\`date -d '+5 minutes' ...\` or \`date -d @1700000000 ...\` instead; on macOS,
/bin/date is BSD date. Where the command only quotes the form in text, such as
a commit message, reword that text.
`;

// The engine beneath the mod, settling the call as a rule that allows it would.
const ALLOWED: ToolCheckResult = { decision: "allow", rule: "Bash(date:*)" };

// The date on PATH: GNU's or BSD's, told apart by whether `date --version`
// succeeds, or one that cannot be started.
type DateOnPath = "gnu" | "bsd" | "missing";

const engine = (on: On, date: DateOnPath): void => {
  on("tool.check", { tool: "Bash" }, () => ALLOWED);
  on("process.run", (_, e) =>
    e.argv[0] !== "date" || date === "missing"
      ? { deny: `${e.argv[0]}: command not found` }
      : {
          value: {
            exitCode: date === "gnu" ? 0 : 1,
            stdout: "",
            stderr: "",
            isStdoutTruncated: false,
            isStderrTruncated: false,
          },
        },
  );
};

// The verdict on a Bash call of `command`.
const check = async (
  $: { tool: { check: (input: never) => Promise<ToolCheckResult> } },
  command: string,
): Promise<ToolCheckResult> =>
  $.tool.check({
    tool: "Bash",
    input: { command, description: "Runs a command" },
  } as never);

describe("block-bsd-date", () => {
  // GNU date has no -v, so the call is blocked, over a rule that allows it.
  test("blocks -v under GNU date", async ($, on) => {
    engine(on, "gnu");
    expect(await check($, "date -v-7d +%F")).toMatchObject({
      decision: "deny",
      reason: BLOCKED,
    });
  });

  // BSD date takes -v, the form it documents, so the call passes.
  test("passes -v under BSD date", async ($, on) => {
    engine(on, "bsd");
    expect(await check($, "date -v-7d +%F")).toEqual(ALLOWED);
  });

  // Where date cannot be started there is no GNU date to fail, and the call
  // passes.
  test("passes where date cannot be started", async ($, on) => {
    engine(on, "missing");
    expect(await check($, "date -v-7d +%F")).toEqual(ALLOWED);
  });

  // Where the shell would run a bare date with -v, -j, or -r and a number, the
  // call is blocked: at the start of any line, after a separator or a space,
  // inside $(...), with options before, or with a GNU fallback after it, which
  // the GNU date here makes the only half that runs. The same text after a space
  // inside a quoted argument is caught too.
  for (const command of [
    "date -j -f %F 2026-09-29 +%a",
    "date -u -v+5M +%H:%M",
    "date -r 1797234256",
    "date -r1797234256",
    'since="$(date -v-7d +%F)"',
    "x=$(date -r 1797234256)",
    "since=`date -v-7d +%F`",
    "x=`date -r 1797234256`",
    "date -r 1797234256>out",
    "date -r 1797234256<in",
    "cd dir;date -v-1d",
    "echo start\ndate -v-1d",
    "date -v-7d 2>/dev/null || date -d '7 days ago'",
    "git commit -m 'run date -v-7d here'",
  ]) {
    test(`blocks ${JSON.stringify(command)}`, async ($, on) => {
      engine(on, "gnu");
      expect(await check($, command)).toMatchObject({
        decision: "deny",
        reason: BLOCKED,
      });
    });
  }

  // Where the date is GNU date's own form, -r names a file, or the date is not
  // a bare one, the call passes. A path such as /bin/date names its own date,
  // and a quote or `|` right before the word marks an argument to another
  // command.
  for (const command of [
    "date -d '-7 days' +%F",
    "date -d @1797234256",
    "date -u +%FT%T",
    "date --version",
    "date -r file",
    "date -r 2026-12-18.md",
    "/bin/date -v-7d +%F",
    "update -v",
    "echo x |date -v-7d",
    "git commit -m 'date -v is BSD'",
    "",
  ]) {
    test(`passes ${JSON.stringify(command)}`, async ($, on) => {
      engine(on, "gnu");
      expect(await check($, command)).toEqual(ALLOWED);
    });
  }
});
