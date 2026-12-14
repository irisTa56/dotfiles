import type { Register } from "claude-code";

// A model above Sonnet, which only the user or a skill names.
const aboveSonnet = (model: unknown): model is string =>
  typeof model === "string" && !/haiku|sonnet/.test(model);

// A tool argument the call gives a value: one passed empty or null names
// nothing, as an omitted one does.
const given = (value: unknown): boolean =>
  value !== undefined && value !== null && value !== "";

// Keeps a subagent off a model above Sonnet that nobody named, alongside
// CLAUDE_CODE_SUBAGENT_MODEL, which caps a subagent passed no model, and keeps
// a session start_session starts on this session's model unless the call, or
// the saved environment it names, brings one.
export const register: Register = (on) => {
  // The variable does not reach the built-in Explore, which would otherwise run
  // on the session's model. An Explore defined elsewhere keeps the model its
  // definition names.
  on("agent.spawn", (_, e, next) =>
    next(
      e.subagentType === "Explore" &&
        e.provider.plugin === "engine" &&
        e.model === undefined
        ? { ...e, model: "sonnet" }
        : e,
    ),
  );

  // The model leads an Agent call's description, since the desktop app's
  // permission prompt for an Agent call shows the description and not the
  // ask's reason. Once an Agent call passing a model above Sonnet is prompted
  // with the reason in sight, this rewrite can go.
  // A description that already leads with the prefix this hook writes passes
  // unchanged, so a call whose model wrote the prefix itself is not refused in
  // auto mode for a hook having changed its input, and the prefix never doubles.
  on("tool.call", { tool: "Agent" }, (_, e, next) => {
    const { model, description } = e as typeof e & {
      model?: unknown;
      description?: string;
    };
    if (!aboveSonnet(model)) return next(e);
    const prefix = `Runs on ${model}`;
    if (description === prefix || description?.startsWith(`${prefix}:`))
      return next(e);
    return next({
      ...e,
      description: description ? `${prefix}: ${description}` : prefix,
    });
  });

  // CLAUDE_CODE_SUBAGENT_MODEL also caps a session start_session starts with
  // no model, where the session's own model is the one expected. Only a call
  // the tool takes a model on, and that names no saved environment bringing
  // its own, gets it: a fork ignores one, a proposal starts from its task_id
  // alone, an offer is a title alone, and a cloud start takes none.
  on(
    "tool.call",
    { tool: "mcp__ccd_session__start_session" },
    async ($, e, next) => {
      const call = e as typeof e & {
        model?: unknown;
        context?: unknown;
        proposal_id?: unknown;
        initiation?: unknown;
        preset?: unknown;
        target?: unknown;
      };
      const takesModel =
        call.context !== "fork" &&
        !given(call.proposal_id) &&
        call.initiation !== "offer" &&
        !given(call.preset) &&
        call.target !== "cloud";
      return next(
        takesModel && !given(call.model)
          ? { ...e, model: await $.session.model() }
          : e,
      );
    },
  );

  // Puts an Agent call that names a model above Sonnet to the user, so a prompt
  // they did not expect shows the agent choosing it itself. It asks rather than
  // blocks because the user or a skill may have named that model. A deny the
  // rules, the mode or a PreToolUse hook reached stands, and an ask they
  // reached keeps its own reason beside this one.
  on("tool.check", { tool: "Agent" }, async (_, e, next) => {
    const verdict = await next(e);
    const { model } = e.input as { model?: unknown };
    if (verdict.decision === "deny" || !aboveSonnet(model)) return verdict;
    const reason = `It runs the subagent on ${model}: allow it only if you or a skill named that model.`;
    return verdict.decision === "ask"
      ? {
          ...verdict,
          reason: verdict.reason ? `${verdict.reason} ${reason}` : reason,
        }
      : { decision: "ask", reason };
  });
};
