import type { EngineInterface, Register } from "claude-code";

// The desktop app's asks, in its note on each side session's turn, to tell the
// user the outcome, or that the session waits for the user, which its own row
// already shows. A note rides on whatever prompt comes next, the user's own
// included, as well as on the turn the app starts for it. The app ends a note
// in more than one way, some with no ask at all, so a note left untouched is no
// sign its wording changed.
const NOTE_ASK =
  /, and (?:mention the outcome to the user in one line when relevant|if it still waits, tell the user so in one line)\.(?: They answer it in that session,[^\n]*)?/g;

// Calls off a note's ask where the note rides on a prompt of the user's.
const NOTE_COUNTER =
  "Leave out what a side session's note asks you to tell the user, its outcome or that it waits, unless the user's own message asks about it: the user reads it in that session.";

// The same ask in the turn the app starts once a parent session's side
// sessions are idle, after its clause on steps their results unblock.
const EVENT_ASK =
  /Otherwise tell the user the outcome in one or two lines \(with PR links if any\)\./g;

// Asks for a fixed line rather than none: Claude Code sends an empty reply
// back with a request for visible output, and the relay returns with it.
const EVENT_REPLACEMENT =
  "Otherwise, unless a note asks this session for something, reply with exactly `子セッションの通知を受信。` and nothing else: the user reads each session's report in that session, and an empty reply is sent back with a request for output.";

// The app's own turn, told by the closing tag: the reminder the app puts on a
// prompt in a session another session started names the opening one.
const EVENT = /<\/side-sessions-event>/;

// Replaces the event's ask, and logs it when not found: every such event ends
// with it, so a miss means the app's wording changed, and the relay is back
// until this file follows it.
const quietEvent = ($: EngineInterface, text: string): string => {
  const quieted = text.replace(EVENT_ASK, EVENT_REPLACEMENT);
  if (quieted === text)
    $.ui.log(
      "side-session-quiet found no ask to replace in a side-sessions event, so the parent session may relay its side sessions' reports again",
    );
  return quieted;
};

// Keeps a parent session from narrating its side sessions' progress, which the
// user already reads in those sessions. The app's ask sits at the end of every
// such event, where it outweighs the agentic-work.md rule saying the same. The
// turn still starts, so a step their results unblock goes on.
//
// Only the event, which the app sends by itself, has its text rewritten. A note
// can ride on the user's approval of a push, and auto mode has mostly refused
// what the user approved in a prompt whose text a hook changed, so that text
// stays as it came and the ask is called off in the context beside it.
export const register: Register = (on) => {
  on(
    "prompt.submit",
    {
      text: /<side-sessions-event>|mention the outcome to the user|if it still waits, tell the user so/,
    },
    ($, e, next) => {
      const quieted = e.text.replace(NOTE_ASK, ".");
      if (EVENT.test(e.text))
        return next({ ...e, text: quietEvent($, quieted) });
      if (quieted === e.text) return next(e);
      return next({ ...e, context: [...(e.context ?? []), NOTE_COUNTER] });
    },
  );
};
