import { helixMessageCloudFrameSchema } from "../../../shared/helix-message-cloud";
import { helixCodexMirrorFrameSchema } from "../../../shared/helix-codex-mirror-frame";
import { Lexer, type Token } from "marked";
import { renderToString as renderMathToString } from "katex";

const renderedMirrorTurn = new WeakMap<HTMLLIElement, string>();
const renderedActivityTurn = new WeakMap<HTMLLIElement, string>();

function appendTextWithMath(parent: HTMLElement, value: string): void {
  const doc = parent.ownerDocument;
  const delimiter = /(\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|\\\[([\s\S]+?)\\\]|\\\(([^\n]+?)\\\))/g;
  let cursor = 0;
  for (const match of value.matchAll(delimiter)) {
    const at = match.index ?? cursor;
    if (at > cursor) parent.append(doc.createTextNode(value.slice(cursor, at)));
    const expression = match[2] ?? match[3] ?? match[4] ?? match[5] ?? "";
    try {
      const html = renderMathToString(expression, { output: "mathml", trust: false,
        throwOnError: true, displayMode: Boolean(match[2] || match[4]) });
      const math = new DOMParser().parseFromString(html, "text/html").querySelector("math");
      if (!math) throw new Error("math_missing");
      parent.append(doc.importNode(math, true));
    } catch {
      parent.append(doc.createTextNode(match[0]));
    }
    cursor = at + match[0].length;
  }
  if (cursor < value.length) parent.append(doc.createTextNode(value.slice(cursor)));
}

function appendInline(parent: HTMLElement, tokens: readonly Token[]): void {
  const doc = parent.ownerDocument;
  for (const token of tokens) {
    if (token.type === "br") { parent.append(doc.createElement("br")); continue; }
    if (token.type === "codespan") {
      const code = doc.createElement("code");
      code.textContent = token.text;
      parent.append(code);
      continue;
    }
    if (token.type === "strong" || token.type === "em" || token.type === "del") {
      const element = doc.createElement(token.type);
      appendInline(element, token.tokens ?? []);
      parent.append(element);
      continue;
    }
    if (token.type === "link") {
      const href = token.href.trim();
      const safe = /^(?:https?:|mailto:)/i.test(href);
      const element = doc.createElement(safe ? "a" : "span");
      if (safe && element instanceof HTMLAnchorElement) {
        element.href = href;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
      }
      appendInline(element, token.tokens ?? []);
      parent.append(element);
      continue;
    }
    if (token.type === "image") {
      appendTextWithMath(parent, token.text || "[image]");
      continue;
    }
    if (token.type === "text" || token.type === "escape") {
      const nested = "tokens" in token && Array.isArray(token.tokens) ? token.tokens : null;
      if (nested) appendInline(parent, nested);
      else appendTextWithMath(parent, token.text);
      continue;
    }
    appendTextWithMath(parent, token.raw);
  }
}

function appendBlocks(parent: HTMLElement, tokens: readonly Token[]): void {
  const doc = parent.ownerDocument;
  for (const token of tokens) {
    if (token.type === "space") continue;
    if (token.type === "heading" || token.type === "paragraph" || token.type === "text") {
      const name = token.type === "heading" ? `h${Math.min(token.depth + 2, 6)}` : "p";
      const element = doc.createElement(name);
      appendInline(element, token.tokens ?? Lexer.lexInline(token.text, { gfm: true, breaks: true }));
      parent.append(element);
      continue;
    }
    if (token.type === "list") {
      const list = doc.createElement(token.ordered ? "ol" : "ul");
      for (const row of token.items) {
        const item = doc.createElement("li");
        appendBlocks(item, row.tokens);
        list.append(item);
      }
      parent.append(list);
      continue;
    }
    if (token.type === "blockquote") {
      const quote = doc.createElement("blockquote");
      appendBlocks(quote, token.tokens ?? []);
      parent.append(quote);
      continue;
    }
    if (token.type === "code") {
      const pre = doc.createElement("pre");
      const code = doc.createElement("code");
      code.textContent = token.text;
      pre.append(code);
      parent.append(pre);
      continue;
    }
    if (token.type === "hr") { parent.append(doc.createElement("hr")); continue; }
    const fallback = doc.createElement("p");
    fallback.textContent = token.raw;
    parent.append(fallback);
  }
}

function renderRichMessage(doc: Document, value: string, className: string): HTMLElement {
  const root = doc.createElement("div");
  root.className = className;
  try { appendBlocks(root, Lexer.lex(value, { gfm: true, breaks: true })); }
  catch { root.textContent = value; }
  return root;
}

function renderCodexMirror(list: HTMLOListElement, candidate: unknown): boolean {
  const parsed = helixCodexMirrorFrameSchema.safeParse(candidate);
  if (!parsed.success) return false;
  const { taskId, turns, sourceStatus } = parsed.data;
  const doc = list.ownerDocument;
  const cloud = doc.getElementById("cloud");
  const filter = doc.getElementById("lane-filter");
  if (filter) filter.hidden = true;
  const taskChanged = list.dataset.taskId !== taskId || cloud?.dataset.mode !== "codex_mirror";
  const previousScrollTop = list.scrollTop;
  const followingLatest = list.scrollHeight - list.clientHeight - previousScrollTop <= 12;
  if (taskChanged)
    list.replaceChildren();
  list.dataset.taskId = taskId;
  if (cloud) cloud.dataset.mode = "codex_mirror";
  const title = doc.querySelector("#cloud h1");
  if (title) title.textContent = "Codex conversation";
  const hint = doc.getElementById("hint");
  if (hint) hint.textContent = sourceStatus === "reconnecting"
    ? `Task ${taskId} · Reconnecting to Codex · showing last verified turns`
    : `Task ${taskId} · Last three visible turns · read only`;
  const existing = new Map(Array.from(list.children)
    .filter((child): child is HTMLLIElement => child instanceof HTMLLIElement)
    .map(child => [child.dataset.turnId, child]));
  const keep = new Set(turns.map(turn => turn.id));
  for (const [id, item] of existing) {
    if (!id || keep.has(id) || item.classList.contains("leaving")) continue;
    item.classList.add("leaving");
    window.setTimeout(() => item.remove(), 670);
  }
  if (!turns.length && !list.querySelector(".empty")) {
    const empty = doc.createElement("li");
    empty.className = "empty";
    empty.textContent = "Waiting for visible turns from this Codex task.";
    list.append(empty);
  } else if (turns.length) list.querySelector(".empty")?.remove();
  for (const turn of turns) {
    let item = existing.get(turn.id);
    if (!item || item.classList.contains("leaving")) {
      item = doc.createElement("li");
      item.className = "turn";
      item.dataset.turnId = turn.id;
    }
    const contentKey = JSON.stringify([turn.user, turn.updates, turn.assistant, turn.assistantPhase, turn.status]);
    if (renderedMirrorTurn.get(item) === contentKey && item.parentElement === list)
      continue;
    item.replaceChildren();
    if (turn.user) {
      const userLabel = doc.createElement("div");
      userLabel.className = "label";
      userLabel.textContent = "You";
      item.append(userLabel, renderRichMessage(doc, turn.user, "prompt rich-message"));
    }
    for (const update of (turn.updates ?? []).slice(-3)) {
      const updateLabel = doc.createElement("div");
      updateLabel.className = "label assistant-label";
      updateLabel.textContent = "Codex · update";
      item.append(updateLabel, renderRichMessage(doc, update, "report rich-message"));
    }
    if (turn.assistant) {
      const assistantLabel = doc.createElement("div");
      assistantLabel.className = "label assistant-label";
      assistantLabel.textContent = "Codex";
      const state = doc.createElement("span");
      state.className = "state";
      state.textContent = turn.assistantPhase === "final_answer" ? "Answer"
        : turn.status === "interrupted" ? "Interrupted" : "Working";
      assistantLabel.append(state);
      item.append(assistantLabel, renderRichMessage(doc, turn.assistant, "report rich-message"));
    }
    list.append(item);
    renderedMirrorTurn.set(item, contentKey);
  }
  // Polling must not yank the reader back to the newest bubble while they
  // inspect an older turn. A new task starts at its latest turn.
  list.scrollTop = taskChanged || followingLatest ? list.scrollHeight : previousScrollTop;
  return true;
}

function renderSessionActivity(list: HTMLOListElement, frame: ReturnType<typeof helixMessageCloudFrameSchema.parse>): boolean {
  const doc = list.ownerDocument;
  const cloud = doc.getElementById("cloud");
  const sourceKey = `${frame.helixConversationId}:activity:${frame.pairing?.bindingId ?? "unpaired"}`;
  const sourceChanged = list.dataset.sourceKey !== sourceKey || cloud?.dataset.mode !== "session_activity";
  const previousScrollTop = list.scrollTop;
  const followingLatest = list.scrollHeight - list.clientHeight - previousScrollTop <= 12;
  if (sourceChanged) list.replaceChildren();
  list.dataset.sourceKey = sourceKey;
  delete list.dataset.taskId;
  if (cloud) cloud.dataset.mode = "session_activity";
  const title = doc.querySelector("#cloud h1");
  if (title) title.textContent = "Session activity";
  const hint = doc.getElementById("hint");
  const reason = frame.codexSourceReason === "account_link_required" ? "account link required"
    : frame.codexSourceReason === "binding_mismatch" ? "chat or binding mismatch"
    : frame.codexSourceReason === "task_reference_invalid" ? "task reference unsupported"
    : frame.codexSourceReason === "reader_unavailable" ? "reader unavailable"
    : frame.codexSourceReason === "pairing_required" ? "pairing required"
    : frame.codexSourceReason === "pairing_expired" ? "pairing expired"
    : frame.codexSourceReason === "pairing_revoked" ? "pairing revoked" : null;
  if (hint) hint.textContent = `${frame.activityScope === "saved_codex_chats"
    ? "This chat's Cloud Agent DM + owner-approved saved Codex chats + verified Adapter AI runs"
    : "This Helix chat: Cloud Agent DM + exact paired Codex + verified Adapter AI runs"} · Selected Codex: ${frame.pairing?.status === "expired"
    ? "pairing expired" : frame.pairing?.status === "revoked" ? "pairing revoked"
      : frame.codexSourceStatus === "live" ? "stored history reachable (may lag)"
        : frame.codexSourceStatus === "reconnecting" ? "reconnecting; last verified turns"
          : frame.codexSourceStatus ?? "unavailable"}`;
  if (hint && frame.pairing?.taskId) hint.textContent += ` · Task: ${frame.pairing.taskId}`;
  if (hint && reason && frame.codexSourceStatus === "unavailable") hint.textContent += ` (${reason})`;
  if (hint && frame.responsesWorkerStatus)
    hint.textContent += ` · Responses worker: ${frame.responsesWorkerStatus === "not_connected" ? "not connected" :
      frame.responsesWorkerStatus === "activity_recorded" ? "activity recorded; live status unverified" : frame.responsesWorkerStatus}`;
  const filter = doc.getElementById("lane-filter") as HTMLSelectElement | null;
  if (filter) {
    const matchesFilter = (item: HTMLLIElement) => filter.value === "all" ||
      item.dataset.lane === filter.value ||
      filter.value.startsWith("chat:") && item.dataset.sourceChat === filter.value.slice(5) ||
      filter.value.startsWith("run:") && item.dataset.sourceRun === filter.value.slice(4);
    filter.hidden = false;
    if (!filter.dataset.ready) {
      filter.dataset.ready = "true";
      filter.addEventListener("change", () => {
        for (const item of Array.from(list.querySelectorAll<HTMLLIElement>(".turn")))
          item.hidden = !matchesFilter(item);
      });
    }
    const lanes = [...new Set(frame.turns.map(turn => turn.lane).filter((lane): lane is NonNullable<typeof lane> => Boolean(lane)))];
    const chats = [...new Map(frame.turns.flatMap(turn => turn.sourceChat
      ? [[turn.sourceChat.helixConversationId, turn.sourceChat.title] as const] : [])).entries()];
    const runs = [...new Map(frame.turns.flatMap(turn => turn.sourceRun
      ? [[JSON.stringify([turn.sourceRun.helixConversationId, turn.sourceRun.runId,
        turn.sourceRun.adapterRef]), turn.sourceRun] as const]
      : [])).entries()];
    const chosen = sourceChanged ? "all" : filter.value;
    filter.replaceChildren();
    for (const [value, label] of [["all", "All"], ...lanes.map(lane => [lane,
      lane === "cloud_agent_dm" ? "Cloud Agent DM" : lane === "codex_task" ? "Codex" :
      lane === "live_voice" ? "Live Voice" : lane === "responses_worker" ? "Adapter AI" : "Minecraft Adapter"]),
      ...chats.map(([id, title]) => [`chat:${id}`, `Codex · ${title || "Untitled Helix chat"} · ${id.slice(0, 8)}`]),
      ...runs.map(([key, run]) => [`run:${key}`, `Adapter AI · ${run.adapterLabel} · ${run.adapterRef.slice(0, 12)} · ${run.runId.slice(0, 8)} · ${run.chatTitle || "Untitled Helix chat"}`])]) {
      const option = doc.createElement("option"); option.value = value; option.textContent = label;
      filter.append(option);
    }
    filter.value = Array.from(filter.options).some(option => option.value === chosen) ? chosen : "all";
  }
  const current = new Map(Array.from(list.children)
    .filter((child): child is HTMLLIElement => child instanceof HTMLLIElement)
    .map(child => [child.dataset.turnId, child]));
  const keep = new Set(frame.turns.map(turn => turn.id));
  for (const [id, item] of current) if (id && !keep.has(id)) item.remove();
  if (!frame.turns.length) {
    const empty = list.querySelector<HTMLLIElement>(".empty") ?? doc.createElement("li");
    empty.className = "empty";
    empty.textContent = frame.activityScope === "saved_codex_chats"
      ? "No visible activity from this chat, currently readable saved Codex chats, or verified adapter runs. Expired or revoked pairings are omitted."
      : frame.pairing?.status === "expired"
      ? "This chat's Codex pairing expired. Reapprove the exact task in Agent Access; stored Message Codex history is not a live mirror."
      : frame.pairing?.status === "revoked"
        ? "This chat's Codex pairing was revoked. Reapprove the exact task in Agent Access to resume the live mirror."
      : frame.codexSourceStatus === "unpaired"
      ? "This Helix chat has no exact Codex pairing. History in Message Codex may belong to another chat; pair this chat to mirror its task here."
      : frame.codexSourceStatus === "unavailable"
        ? `This chat's Codex conversation could not be read${reason ? ` (${reason})` : ""}. Check the connection diagnostics; stored Message Codex history is not a live mirror.`
        : "No visible turns in this Helix chat yet. Party Chat and voice are not in this feed.";
    if (!empty.isConnected) list.append(empty);
  } else if (frame.turns.length) list.querySelector(".empty")?.remove();
  for (const turn of frame.turns) {
    let item = current.get(turn.id);
    if (!item) { item = doc.createElement("li"); item.className = "turn"; item.dataset.turnId = turn.id; }
    item.dataset.lane = turn.lane ?? "";
    item.dataset.sourceChat = turn.sourceChat?.helixConversationId ?? "";
    item.dataset.sourceRun = turn.sourceRun
      ? JSON.stringify([turn.sourceRun.helixConversationId, turn.sourceRun.runId,
        turn.sourceRun.adapterRef]) : "";
    item.hidden = Boolean(filter && filter.value !== "all" && filter.value !== turn.lane &&
      !(filter.value.startsWith("chat:") && filter.value.slice(5) === item.dataset.sourceChat) &&
      !(filter.value.startsWith("run:") && filter.value.slice(4) === item.dataset.sourceRun));
    const contentKey = JSON.stringify([turn.lane, turn.kind, turn.prompt, turn.report,
      turn.delivery, turn.sourceChat, turn.sourceRun]);
    if (renderedActivityTurn.get(item) !== contentKey) {
      item.replaceChildren();
      const label = doc.createElement("div"); label.className = "label";
      const actor = turn.lane === "cloud_agent_dm" ? "Cloud Agent DM"
        : turn.lane === "codex_task" ? "Codex task"
        : turn.lane === "live_voice" ? "Live Voice"
        : turn.lane === "responses_worker" ? "Adapter AI · Responses" : "Minecraft Adapter";
      label.textContent = turn.author === "user" ? `You · ${actor}`
        : turn.author === "system" ? `CasimirBot · ${actor} status` : actor;
      if (turn.sourceChat) {
        const origin = doc.createElement("span");
        origin.className = "origin";
        origin.textContent = ` · ${turn.sourceChat.title || "Untitled Helix chat"} · ${turn.sourceChat.helixConversationId.slice(0, 8)}${turn.sourceChat.status === "reconnecting" ? " · reconnecting" : ""}`;
        origin.title = `${turn.sourceChat.title || "Untitled Helix chat"} · ${turn.sourceChat.helixConversationId}`;
        label.append(origin);
      }
      if (turn.sourceRun) {
        const origin = doc.createElement("span");
        origin.className = "origin";
        origin.textContent = ` · ${turn.sourceRun.adapterLabel} · ${turn.sourceRun.adapterRef.slice(0, 12)} · run ${turn.sourceRun.runId.slice(0, 8)} · ${turn.sourceRun.chatTitle || "Untitled Helix chat"}`;
        origin.title = `${turn.sourceRun.chatTitle || "Untitled Helix chat"} · ${turn.sourceRun.helixConversationId} · adapter ${turn.sourceRun.adapterRef} · run ${turn.sourceRun.runId}`;
        label.append(origin);
      }
      const state = doc.createElement("span"); state.className = "state";
      state.textContent = turn.kind === "task_report" ? "Task report"
        : turn.kind === "decision" ? turn.report?.status === "unable" ? "Rejected choice" : "Decision proposal"
        : turn.kind === "status" ? "Status"
        : turn.kind === "update" ? "Update"
        : turn.report?.status === "unable" ? "Unable"
        : turn.delivery === "picked_up" ? "Working" : turn.kind === "answer" ? "Answer" : "Message";
      label.append(state); item.append(label);
      const value = turn.report?.text ?? turn.prompt;
      item.append(renderRichMessage(doc, value, turn.report ? "report rich-message" : "prompt rich-message"));
      renderedActivityTurn.set(item, contentKey);
    }
    if (item.parentElement !== list) list.append(item);
  }
  list.scrollTop = sourceChanged || followingLatest ? list.scrollHeight : previousScrollTop;
  return true;
}

/** All content is assigned as text, never interpreted as HTML from a task report. */
export function renderMessageCloud(list: HTMLOListElement, candidate: unknown): boolean {
  if (renderCodexMirror(list, candidate)) return true;
  const parsed = helixMessageCloudFrameSchema.safeParse(candidate);
  if (!parsed.success) return false;
  if (parsed.data.source === "session_activity") return renderSessionActivity(list, parsed.data);
  const cloud = list.ownerDocument.getElementById("cloud");
  if (cloud?.dataset.mode === "codex_mirror") list.replaceChildren();
  const isCloudAgent = parsed.data.source === "cloud_agent_dm";
  const filter = list.ownerDocument.getElementById("lane-filter");
  if (filter) filter.hidden = true;
  if (cloud) cloud.dataset.mode = isCloudAgent && parsed.data.displayMode !== "reports" ? "cloud_agent_dm" : "task_reports";
  delete list.dataset.taskId;
  const title = list.ownerDocument.querySelector("#cloud h1");
  if (title) title.textContent = isCloudAgent ? "Cloud Agent DM" : "Message Codex";
  const hint = list.ownerDocument.getElementById("hint");
  if (hint) hint.textContent = `${isCloudAgent && parsed.data.displayMode !== "reports" ? "API conversation" : "Task reports"} · Codex pairing: ${parsed.data.pairing?.status ?? "unavailable"} · Task: ${parsed.data.pairing?.taskId ?? "not verified"}`;
  const sourceKey = `${parsed.data.helixConversationId}:${parsed.data.source ?? "message_codex"}:${parsed.data.pairing?.bindingId ?? "none"}`;
  if (list.dataset.sourceKey !== sourceKey) list.replaceChildren();
  list.dataset.sourceKey = sourceKey;
  const turns = parsed.data.turns;
  const document = list.ownerDocument;
  const current = new Map(Array.from(list.children)
    .filter((child): child is HTMLLIElement => child instanceof HTMLLIElement)
    .map(child => [child.dataset.turnId, child]));
  const keep = new Set(turns.map(turn => turn.id));
  for (const [id, child] of current) {
    if (!id || keep.has(id) || child.classList.contains("leaving")) continue;
    child.classList.add("leaving");
    window.setTimeout(() => child.remove(), 670);
  }
  if (turns.length === 0 && !list.querySelector(".empty")) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = isCloudAgent ? parsed.data.displayMode === "reports"
      ? "No Codex task report in this conversation yet." : "Your Cloud Agent DM turns will appear here."
      : "Your Message Codex turns will appear here.";
    list.append(empty);
  } else if (turns.length > 0) list.querySelector(".empty")?.remove();
  for (const turn of turns) {
    let item = current.get(turn.id);
    if (!item || item.classList.contains("leaving")) {
      item = document.createElement("li");
      item.className = "turn";
      item.dataset.turnId = turn.id;
    }
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = turn.author === "cloud_agent" ? "Cloud agent · reply"
      : turn.author === "user" && isCloudAgent ? "You · to cloud agent"
      : turn.report ? "Codex · task report" : "You · to Codex";
    const state = document.createElement("span");
    state.className = "state";
    state.textContent = turn.author === "user" && isCloudAgent ? "Sent"
      : turn.author === "cloud_agent" ? "Reply"
      : turn.report?.status === "unable" ? "Unable"
      : turn.delivery === "reported" ? "Completed"
      : turn.delivery === "picked_up" ? "Working" : "Queued";
    label.append(state);
    item.replaceChildren(label);
    if (turn.report) {
      const report = document.createElement("p");
      report.className = "report";
      report.textContent = turn.report.text;
      item.append(report);
    } else {
      const prompt = document.createElement("p");
      prompt.className = "prompt";
      prompt.textContent = turn.prompt;
      item.append(prompt);
    }
    list.append(item);
  }
  return true;
}
