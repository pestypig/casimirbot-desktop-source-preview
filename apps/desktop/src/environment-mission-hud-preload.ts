import { ipcRenderer } from "electron";
import {
  DESKTOP_ENVIRONMENT_MISSION_HUD_CLEAR_CHANNEL,
  DESKTOP_ENVIRONMENT_MISSION_HUD_RENDER_CHANNEL,
} from "./channels";
import { renderMissionHudEvents } from "./environment-mission-hud-renderer";

const withList = (callback: (list: HTMLOListElement) => void) => {
  const run = () => {
    const list = document.getElementById("events");
    if (list instanceof HTMLOListElement) callback(list);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else run();
};

ipcRenderer.on(DESKTOP_ENVIRONMENT_MISSION_HUD_RENDER_CHANNEL, (_event, value: unknown) => {
  withList(list => { renderMissionHudEvents(list, value); });
});

ipcRenderer.on(DESKTOP_ENVIRONMENT_MISSION_HUD_CLEAR_CHANNEL, () => {
  withList(list => list.replaceChildren());
});
