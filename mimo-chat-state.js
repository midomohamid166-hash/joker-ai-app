// Maps chat events to Mimo states. No DOM access: the page renders through onState(state, label).
// Load with <script src="./mimo-chat-state.js"></script>, then call createMimoChatState().
(function (root) {
  "use strict";
  const LABELS = Object.freeze({ idle: "ساكت", think: "بيفكر", talk: "بيتكلم", sorry: "بيعتذر" });

  function createMimoChatState({
    onState = () => {},
    setTimer = (fn, ms) => root.setTimeout(fn, ms),
    clearTimer = id => root.clearTimeout(id),
    msPerChar = 45,
    minTalkMs = 1200,
    maxTalkMs = 8000,
    sorryMs = 3000,
  } = {}) {
    let state = "idle", timer = null, latest = 0;

    function set(next) {
      if (next === state) return;
      state = next;
      const senseEvent = next === "talk" ? "audio" : next === "think" ? "timing" : next === "sorry" ? "quality" : "visual";
      try { root.JokerSensoryRuntime?.observe("domain", { agentId: "mimo", source: "mimo.chat.state", status: next }); root.JokerSensoryRuntime?.observe(senseEvent, { agentId: "mimo", source: "mimo.chat.state", status: next }); } catch (_) {}
      // A rendering bug must never break the chat request that reported the event.
      try {
        const rendered = onState(next, LABELS[next]);
        if (rendered === true) {
          root.JokerSensoryRuntime?.observe("domain", {
            agentId: "mimo", sense: "الحالة", source: "mimo.chat.state.render",
            expected: LABELS[next], actual: LABELS[next], status: "observed"
          });
        }
      } catch (error) { root.console?.warn("Mimo render failed:", error); }
    }
    function stopTimer() {
      if (timer !== null) clearTimer(timer);
      timer = null;
    }
    function hold(next, ms) {
      set(next);
      timer = setTimer(() => { timer = null; set("idle"); }, ms);
    }
    function reset() {
      latest++;
      stopTimer();
      set("idle");
    }
    // Call when a message is sent. The returned handle settles this request only once,
    // and is ignored after a newer request or reset().
    function startRequest() {
      const id = ++latest;
      let settled = false;
      stopTimer();
      try { root.JokerSensoryRuntime?.observe("interaction", { agentId: "mimo", source: "mimo.chat.request", status: "started" }); } catch (_) {}
      set("think");
      const settle = action => {
        if (settled || id !== latest) return;
        settled = true;
        action();
      };
      return {
        reply: text => settle(() => hold("talk", Math.min(maxTalkMs, Math.max(minTalkMs, String(text ?? "").length * msPerChar)))),
        error: () => settle(() => hold("sorry", sorryMs)),
        cancel: () => settle(() => set("idle")),
      };
    }
    return { startRequest, reset, get state() { return state; } };
  }

  root.createMimoChatState = createMimoChatState;
})(globalThis);
