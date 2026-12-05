import type { Register } from "claude-code";

// A connector's tool, whose server a Desktop session names by a UUID.
const CONNECTOR_TOOL = /^mcp__[0-9a-f-]{36}__/;

// The Desktop app's tool that types a command into the user's own terminal, outside
// the Bash tool and so outside any sandbox. The app's other tools stay with the
// engine: its browser is called too often for a person to read each prompt, and it
// already shows its own card before raising a permission mode or deleting a session.
const TERMINAL_RUN = /^mcp__terminal__run_in_terminal$/;

// Lays a base under the permission rules: a connector acts on outside services
// under the user's account, and the terminal tool runs commands no sandbox holds,
// where a wrong call cannot be taken back, so where the engine would ask, a person
// answers rather than auto mode's classifier. The engine asks for any tool no rule
// names, so a connector tool added later is covered without anyone listing it, and
// a deny or allow rule sits on top.
export const register: Register = (on) => {
  on("tool.check", { tool: CONNECTOR_TOOL }, async (_, e, next) => {
    const verdict = await next(e);
    // A read its server declares keeps the mode's own ask, since a prompt on every
    // read would teach the user to approve without looking.
    return verdict.decision === "ask" && !e.isReadOnly
      ? { decision: "ask", reason: "connector tool that may need attention" }
      : verdict;
  });
  // Any command can be typed, so a read-only flag on the call vouches for nothing.
  on("tool.check", { tool: TERMINAL_RUN }, async (_, e, next) => {
    const verdict = await next(e);
    return verdict.decision === "ask"
      ? {
          decision: "ask",
          reason: "command typed into your terminal, outside any sandbox",
        }
      : verdict;
  });
};
