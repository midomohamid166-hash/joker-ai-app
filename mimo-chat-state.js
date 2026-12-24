/* Mimo chat-state controller — presentation state only. */
(() => {
  "use strict";
  const STATES = Object.freeze({
    silent: "ساكت",
    welcome: "يرحب",
    happy: "سعيد",
    thinking: "بيفكر",
    speaking: "بيتكلم",
    apologizing: "بيعتذر"
  });
  let timer = 0;
  function setState(state, returnTo = null, delay = 0) {
    const chip = document.getElementById("mimoChip");
    const label = document.getElementById("mimoState");
    if (!chip || !label) return;
    const value = Object.prototype.hasOwnProperty.call(STATES, state) ? STATES[state] : state;
    chip.dataset.state = value;
    label.textContent = "ميمو · " + value;
    if (timer) window.clearTimeout(timer);
    if (returnTo && delay > 0) {
      timer = window.setTimeout(() => setState(returnTo), delay);
    }
  }
  function on(eventName, handler) {
    document.addEventListener(eventName, handler);
  }
  on("joker:chat-start", () => setState("thinking"));
  on("joker:chat-reply", () => setState("speaking", "happy", 2200));
  on("joker:chat-error", () => setState("apologizing", "silent", 3200));
  on("joker:chat-welcome", () => setState("welcome", "silent", 2600));
  on("joker:chat-idle", () => setState("silent"));
  window.MimoChatState = Object.freeze({
    set: setState,
    STATES,
    emit(name) { document.dispatchEvent(new CustomEvent("joker:chat-" + name)); }
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      const feed = document.getElementById("feed");
      if (feed && !feed.querySelector(".bubble-row")) setState("welcome", "silent", 2600);
    }, { once: true });
  } else {
    const feed = document.getElementById("feed");
    if (feed && !feed.querySelector(".bubble-row")) setState("welcome", "silent", 2600);
  }
})();
