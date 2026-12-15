import type { Register } from "claude-code";

const MARK = "🔔";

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
  on("tool.call", { tool: SCHEDULE }, (_, e, next) => {
    const { fireAt, title, taskId } = e as typeof e & ScheduleCall;
    // A title that already starts with the mark passes unchanged, so a call
    // whose model wrote the mark itself is not refused in auto mode for a hook
    // having changed its input, and the mark never doubles.
    if (!fireAt || title?.startsWith(MARK)) return next(e);
    // An update carries nothing of the title the task already has, so marking
    // one that gives no title would overwrite that title with the taskId.
    if (e.tool === UPDATE && !title)
      return {
        deny: `A one-time task's title starts with ${MARK}. Read this task's title with list_scheduled_tasks, or take its taskId where it has none, then send the call again with that, starting with ${MARK} and a space, as \`title\`.`,
      };
    // A create with no title would show its taskId, so the mark goes in front
    // of that.
    return next({ ...e, title: `${MARK} ${title || taskId}` } as typeof e);
  });
};
