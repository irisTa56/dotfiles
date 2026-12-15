import type { Register } from "claude-code";

const MARK = "🔔 ";

const SCHEDULE = /^mcp__scheduled-tasks__(?:create|update)_scheduled_task$/;
const UPDATE = "mcp__scheduled-tasks__update_scheduled_task";

type ScheduleCall = {
  fireAt?: unknown;
  title?: string | null;
  taskId?: string;
};

// Starts a one-time scheduled task's title with 🔔, so it stands apart from
// recurring tasks in Desktop's task list and sidebar.
export const register: Register = (on) => {
  // A title that already starts with the mark passes unchanged, so a call
  // whose model wrote the mark itself is not refused in auto mode for a hook
  // having changed its input, and the mark never doubles. A call with no title
  // gets the mark in front of its taskId, which Desktop shows in its place.
  on("tool.call", { tool: SCHEDULE }, (_, e, next) => {
    const { fireAt, title, taskId } = e as typeof e & ScheduleCall;
    if (!fireAt || title?.startsWith(MARK)) return next(e);
    return next({ ...e, title: `${MARK}${title || taskId}` } as typeof e);
  });

  // An update that makes a task one-time without a title carries nothing of
  // the title the task already has, so marking it would overwrite that title;
  // the call is sent back for one instead.
  on("tool.check", { tool: UPDATE }, (_, e, next) => {
    const { fireAt, title } = e.input as ScheduleCall;
    if (!fireAt || title) return next(e);
    return {
      decision: "deny",
      reason: `A one-time task's title starts with ${MARK.trim()}. Send the call again with the task's title, starting with ${MARK.trim()}, as \`title\`.`,
    };
  });
};
