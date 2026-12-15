import type { On } from "claude-code";
import { describe, expect, test } from "claude-code/testing";

const CREATE = "mcp__scheduled-tasks__create_scheduled_task" as const;
const UPDATE = "mcp__scheduled-tasks__update_scheduled_task" as const;

const FIRE_AT = "2026-12-21T09:00:00+09:00";

// Runs a call of `tool` and returns the title the tool received. The tool
// itself is stubbed, so no task is saved.
const call = async (
  $: { tool: { call: (input: never) => Promise<unknown> } },
  on: On,
  tool: typeof CREATE | typeof UPDATE,
  input: Record<string, unknown>,
): Promise<unknown> => {
  const seen = { title: "not reached" as unknown };
  on("tool.call", { tool }, (_, e) => {
    seen.title = (e as typeof e & { title?: unknown }).title;
    return { result: "ok" };
  });
  await $.tool.call({ tool, ...input } as never);
  return seen.title;
};

describe("a one-time task being created", () => {
  test("gets 🔔 in front of its title", async ($, on) => {
    expect(
      await call($, on, CREATE, {
        taskId: "trial-reminder-once",
        prompt: "p",
        description: "d",
        fireAt: FIRE_AT,
        title: "Trial reminder",
      }),
    ).toBe("🔔 Trial reminder");
  });

  test("keeps a title that already starts with 🔔 as it is", async ($, on) => {
    expect(
      await call($, on, CREATE, {
        taskId: "trial-reminder-once",
        prompt: "p",
        description: "d",
        fireAt: FIRE_AT,
        title: "🔔 Trial reminder",
      }),
    ).toBe("🔔 Trial reminder");
  });

  // A title passed empty or null names nothing, as an omitted one does.
  for (const title of [undefined, "", null]) {
    test(`that passes title as ${JSON.stringify(title)} is titled 🔔 and its taskId`, async ($, on) => {
      expect(
        await call($, on, CREATE, {
          taskId: "trial-reminder-once",
          prompt: "p",
          description: "d",
          fireAt: FIRE_AT,
          ...(title === undefined ? {} : { title }),
        }),
      ).toBe("🔔 trial-reminder-once");
    });
  }
});

describe("a task being created with no one-time run", () => {
  // A fireAt passed empty or null names no moment, as an omitted one does.
  for (const fireAt of [undefined, "", null]) {
    test(`keeps its title where fireAt is ${JSON.stringify(fireAt)}`, async ($, on) => {
      expect(
        await call($, on, CREATE, {
          taskId: "daily-check",
          prompt: "p",
          description: "d",
          cronExpression: "0 9 * * *",
          title: "Daily check",
          ...(fireAt === undefined ? {} : { fireAt }),
        }),
      ).toBe("Daily check");
    });
  }
});

describe("a task being updated to a one-time run", () => {
  test("gets 🔔 in front of the title the call gives", async ($, on) => {
    expect(
      await call($, on, UPDATE, {
        taskId: "daily-check",
        fireAt: FIRE_AT,
        title: "Last check",
      }),
    ).toBe("🔔 Last check");
  });

  // The call does not carry the task's current title, so the hook cannot mark
  // it without overwriting it; the call is sent back for one.
  for (const title of [undefined, "", null]) {
    test(`is blocked, over a rule that allows it, where title is ${JSON.stringify(title)}`, async ($, on) => {
      on("tool.check", { tool: UPDATE }, () => ({ decision: "allow" }));
      expect(
        await $.tool.check({
          tool: UPDATE,
          input: {
            taskId: "daily-check",
            fireAt: FIRE_AT,
            ...(title === undefined ? {} : { title }),
          },
        } as never),
      ).toMatchObject({
        decision: "deny",
        reason:
          "A one-time task's title starts with 🔔. Send the call again with the task's title, starting with 🔔, as `title`.",
      });
    });
  }
});

describe("a task being updated with no one-time run", () => {
  test("keeps the title the call gives", async ($, on) => {
    expect(
      await call($, on, UPDATE, { taskId: "daily-check", title: "Morning" }),
    ).toBe("Morning");
  });

  test("passes with no title to the decision beneath", async ($, on) => {
    on("tool.check", { tool: UPDATE }, () => ({ decision: "allow" }));
    expect(
      await $.tool.check({
        tool: UPDATE,
        input: { taskId: "daily-check", enabled: false },
      } as never),
    ).toMatchObject({ decision: "allow" });
  });
});
