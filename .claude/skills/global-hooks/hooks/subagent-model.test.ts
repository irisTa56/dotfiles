import type { AgentSpawnInput, On } from "claude-code";
import { describe, expect, test } from "claude-code/testing";

// The engine beneath the mod: a spawn starts on the model it reaches it with,
// or on the parent's.
const engine = (on: On): void => {
  on("agent.spawn", (_, e) => ({
    model: e.model ?? e.parentModel,
    agentId: "a1",
  }));
};

// A spawn as the Agent tool makes it from the main session.
const spawn = (over: Partial<AgentSpawnInput>): AgentSpawnInput => ({
  tool_use_id: "t1",
  prompt: "p",
  description: "d",
  subagentType: "Explore",
  provider: { plugin: "engine", tier: "core" },
  parentModel: "claude-opus-5-5",
  background: false,
  fork: false,
  ...over,
});

describe("the Explore model", () => {
  test("is Sonnet where the spawn names none", async ($, on) => {
    engine(on);
    expect((await $.agent.spawn(spawn({}))).model).toBe("sonnet");
  });

  test("is the one the spawn names", async ($, on) => {
    engine(on);
    expect((await $.agent.spawn(spawn({ model: "haiku" }))).model).toBe(
      "haiku",
    );
  });

  test("is left to its definition for an Explore that is not the built-in", async ($, on) => {
    engine(on);
    expect(
      (
        await $.agent.spawn(
          spawn({ provider: { plugin: "flag", tier: "user" } }),
        )
      ).model,
    ).toBe("claude-opus-5-5");
  });

  test("is left alone for any other subagent", async ($, on) => {
    engine(on);
    expect(
      (await $.agent.spawn(spawn({ subagentType: "general-purpose" }))).model,
    ).toBe("claude-opus-5-5");
  });
});

type Observed = {
  // Whether the call reached a person: the permission request the engine
  // raises for an ask, wherever in the call the plugin made it.
  asked: boolean;
  // The description of the Agent call as the permission decision sees it.
  description: unknown;
};

// Runs the call and reports whether it was put to a person and what the
// permission decision saw. The tool itself is stubbed, so no subagent starts,
// and the request is answered with a deny, so nothing waits on a person.
const run = async (
  $: { tool: { call: (input: never) => Promise<unknown> } },
  on: On,
  model: string | undefined,
  description: string | null = "Review the change",
): Promise<Observed> => {
  const seen: Observed = { asked: false, description: undefined };
  on("tool.check", { tool: "Agent" }, async (_, e, next) => {
    seen.description = (e.input as { description?: unknown }).description;
    return next(e);
  });
  on("classic.PermissionRequest", () => {
    seen.asked = true;
    return { decision: { behavior: "deny", message: "no person in a test" } };
  });
  on("tool.call", { tool: "Agent" }, () => ({ result: "ok" }));
  await $.tool
    .call({
      tool: "Agent",
      prompt: "p",
      ...(description === null ? {} : { description }),
      subagent_type: "general-purpose",
      ...(model === undefined ? {} : { model }),
    } as never)
    .catch(() => undefined);
  return seen;
};

describe("an Agent call that names a model above Sonnet", () => {
  for (const model of ["opus", "fable", "claude-opus-5-5"]) {
    test(`asks the user about ${model}`, async ($, on) => {
      expect((await run($, on, model)).asked).toBe(true);
    });

    test(`puts ${model} in front of the description the prompt shows`, async ($, on) => {
      expect((await run($, on, model)).description).toBe(
        `Runs on ${model}: Review the change`,
      );
    });

    test(`shows only the model of a ${model} call that has no description`, async ($, on) => {
      expect((await run($, on, model, null)).description).toBe(
        `Runs on ${model}`,
      );
    });

    test(`leaves a description that already leads with ${model} as it is`, async ($, on) => {
      const description = `Runs on ${model}: Review the change`;
      expect((await run($, on, model, description)).description).toBe(
        description,
      );
    });

    test(`leaves a description that is only the ${model} prefix as it is`, async ($, on) => {
      const description = `Runs on ${model}`;
      expect((await run($, on, model, description)).description).toBe(
        description,
      );
    });

    test(`does not take a description that leads with a longer model name for one that names ${model}`, async ($, on) => {
      const description = `Runs on ${model}-4 reviewers: Review the change`;
      const seen = (await run($, on, model, description)).description;
      expect(typeof seen).toBe("string");
      expect(seen as string).toMatch(
        new RegExp(`^Runs on ${model}(?![\\w.-])`),
      );
    });

    test(`names ${model} in the ask's reason`, async ($, on) => {
      on("tool.check", { tool: "Agent" }, () => ({ decision: "allow" }));
      const verdict = await $.tool.check({
        tool: "Agent",
        input: {
          prompt: "p",
          description: "Review the change",
          subagent_type: "general-purpose",
          model,
        },
      });
      expect(verdict.decision).toBe("ask");
      expect(verdict.reason).toContain(model);
    });
  }
});

describe("an Agent call that names Sonnet, Haiku or no model", () => {
  for (const model of ["sonnet", "haiku", "claude-haiku-5-5", undefined]) {
    test(`is not asked about for ${model ?? "no model"}`, async ($, on) => {
      const seen = await run($, on, model);
      expect(seen.asked).toBe(false);
      expect(seen.description).toBe("Review the change");
    });
  }
});

describe("a PreToolUse hook beneath the plugin", () => {
  test("still denies an Agent call that names opus", async ($, on) => {
    const seen = {
      hookRan: false,
      toolRan: false,
      outcome: undefined as unknown,
    };
    on("classic.PreToolUse", { tool: "Agent" }, () => {
      seen.hookRan = true;
      return { deny: "denied by the test hook" };
    });
    on("tool.call", { tool: "Agent" }, () => {
      seen.toolRan = true;
      return { result: "ok" };
    });
    seen.outcome = await $.tool
      .call({
        tool: "Agent",
        prompt: "p",
        description: "Review the change",
        subagent_type: "general-purpose",
        model: "opus",
      } as never)
      .catch((error: unknown) => error);
    expect(seen.hookRan).toBe(true);
    expect(seen.toolRan).toBe(false);
    expect(seen.outcome).toMatchObject({
      isError: true,
      text: expect.stringContaining("denied by the test hook"),
    });
  });
});

describe("a permission decision beneath the plugin that denies", () => {
  test("still denies an Agent call that names opus, without asking", async ($, on) => {
    const seen = { asked: false, toolRan: false };
    on("tool.check", { tool: "Agent" }, () => ({
      decision: "deny",
      reason: "denied beneath",
    }));
    on("classic.PermissionRequest", () => {
      seen.asked = true;
      return { decision: { behavior: "deny", message: "no person in a test" } };
    });
    on("tool.call", { tool: "Agent" }, () => {
      seen.toolRan = true;
      return { result: "ok" };
    });
    const outcome = await $.tool
      .call({
        tool: "Agent",
        prompt: "p",
        description: "Review the change",
        subagent_type: "general-purpose",
        model: "opus",
      } as never)
      .catch((error: unknown) => error);
    expect(seen.asked).toBe(false);
    expect(seen.toolRan).toBe(false);
    expect(outcome).toMatchObject({
      isError: true,
      text: expect.stringContaining("denied beneath"),
    });
  });
});

describe("a call to a tool other than Agent that carries model: opus", () => {
  test("is not asked about and reaches the permission decision unchanged", async ($, on) => {
    const tool = "mcp__other__spawn";
    const seen = {
      asked: false,
      description: undefined as unknown,
      model: undefined as unknown,
    };
    on("tool.check", { tool }, async (_, e, next) => {
      const input = e.input as { description?: unknown; model?: unknown };
      seen.description = input.description;
      seen.model = input.model;
      return next(e);
    });
    on("classic.PermissionRequest", () => {
      seen.asked = true;
      return { decision: { behavior: "deny", message: "no person in a test" } };
    });
    on("tool.call", { tool }, () => ({ result: "ok" }));
    await $.tool
      .call({
        tool,
        description: "Review the change",
        model: "opus",
      } as never)
      .catch(() => undefined);
    expect(seen.asked).toBe(false);
    expect(seen.description).toBe("Review the change");
    expect(seen.model).toBe("opus");
  });
});

describe("a permission decision beneath the plugin that asks with its own reason", () => {
  test("still asks, keeping that reason", async ($, on) => {
    on("tool.check", { tool: "Agent" }, () => ({
      decision: "ask",
      reason: "beneath has its own concern",
    }));
    const verdict = await $.tool.check({
      tool: "Agent",
      input: {
        prompt: "p",
        description: "Review the change",
        subagent_type: "general-purpose",
        model: "opus",
      },
    });
    expect(verdict.decision).toBe("ask");
    expect(verdict.reason).toContain("beneath has its own concern");
  });
});

const START = "mcp__ccd_session__start_session";

// Runs a start_session call on a session whose own model is Opus and returns
// the model the tool received. The tool itself is stubbed, so no session
// starts.
const start = async (
  $: { tool: { call: (input: never) => Promise<unknown> } },
  on: On,
  input: Record<string, unknown>,
): Promise<unknown> => {
  const seen = { model: "not reached" as unknown };
  on("session.model", () => ({ value: "claude-opus-5-5" }));
  on("tool.call", { tool: START }, (_, e) => {
    seen.model = (e as typeof e & { model?: unknown }).model;
    return { result: "ok" };
  });
  await $.tool.call({ tool: START, ...input } as never);
  return seen.model;
};

describe("a fresh start_session call", () => {
  test("that passes no model runs on the session's own", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        background: "b",
      }),
    ).toBe("claude-opus-5-5");
  });

  test("that passes an empty model runs on the session's own", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        background: "b",
        model: "",
      }),
    ).toBe("claude-opus-5-5");
  });

  // An argument given as an empty string or null names nothing, as if omitted.
  for (const [arg, value] of [
    ["model", null],
    ["preset", ""],
    ["preset", null],
    ["proposal_id", ""],
    ["proposal_id", null],
  ] as const) {
    test(`that passes ${arg} as ${JSON.stringify(value)} runs on the session's own`, async ($, on) => {
      expect(
        await start($, on, {
          initiation: "user_asked",
          title: "t",
          prompt: "p",
          background: "b",
          [arg]: value,
        }),
      ).toBe("claude-opus-5-5");
    });
  }

  test("that names a model runs on that one", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        background: "b",
        model: "claude-sonnet-5-5",
      }),
    ).toBe("claude-sonnet-5-5");
  });
});

// Calls whose input the tool's description gives no model: a fork ignores it,
// a proposal is started with its task_id alone, and an offer is a title alone.
describe("a start_session call that takes no model", () => {
  test("is left without one for a fork", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        context: "fork",
      }),
    ).toBeUndefined();
  });

  test("is left without one for a proposal started by its id", async ($, on) => {
    expect(await start($, on, { proposal_id: "task_1" })).toBeUndefined();
  });

  test("is left without one for an offer", async ($, on) => {
    expect(
      await start($, on, { initiation: "offer", title: "t" }),
    ).toBeUndefined();
  });

  test("is left without one for a call that names a saved environment", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        background: "b",
        preset: "my-environment",
      }),
    ).toBeUndefined();
  });

  test("is left without one for a cloud start", async ($, on) => {
    expect(
      await start($, on, {
        initiation: "user_asked",
        title: "t",
        prompt: "p",
        background: "b",
        target: "cloud",
      }),
    ).toBeUndefined();
  });
});

describe("an Agent call that passes no model", () => {
  test("reaches the tool without one, so the subagent cap still applies", async ($, on) => {
    const seen = { model: "not reached" as unknown };
    on("session.model", () => ({ value: "claude-opus-5-5" }));
    on("tool.call", { tool: "Agent" }, (_, e) => {
      seen.model = (e as typeof e & { model?: unknown }).model;
      return { result: "ok" };
    });
    await $.tool.call({
      tool: "Agent",
      prompt: "p",
      description: "d",
      subagent_type: "general-purpose",
    } as never);
    expect(seen.model).toBeUndefined();
  });
});
