// The typings of "claude-code" are .claude-plugin/types/claude-code/index.d.ts in
// this plugin, git-ignored. Where that file is missing, or its first line names
// another version than `claude --version`, write it with `mise run ts:types` in
// this checkout rather than searching the disk for one.
import type { Register } from "claude-code";
import { register as blockBash } from "./block-bash";
import { register as connectorAsk } from "./connector-ask";
import { register as oneTimeTitle } from "./one-time-title";
import { register as replyLanguage } from "./reply-language";
import { register as reviewLoop } from "./review-loop";
import { register as scheduledChrome } from "./scheduled-chrome";
import { register as sideSessionQuiet } from "./side-session-quiet";
import { register as subagentModel } from "./subagent-model";

// hooks.json takes one module per plugin, so this one registers each of them.
export const register: Register = (on, options) => {
  blockBash(on, options);
  connectorAsk(on, options);
  oneTimeTitle(on, options);
  replyLanguage(on, options);
  reviewLoop(on, options);
  scheduledChrome(on, options);
  sideSessionQuiet(on, options);
  subagentModel(on, options);
};
