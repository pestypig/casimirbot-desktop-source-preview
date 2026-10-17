import { ipcRenderer } from "electron";
import { DESKTOP_MESSAGE_CLOUD_CLOSE_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_RENDER_CHANNEL } from "./channels";
import { renderMessageCloud } from "./message-cloud-renderer";

const ready = (callback: () => void) => {
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  else callback();
};

ready(() => {
  document.getElementById("close")?.addEventListener("click", () => {
    ipcRenderer.send(DESKTOP_MESSAGE_CLOUD_CLOSE_CHANNEL);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") ipcRenderer.send(DESKTOP_MESSAGE_CLOUD_CLOSE_CHANNEL);
  });
});

ipcRenderer.on(DESKTOP_MESSAGE_CLOUD_RENDER_CHANNEL, (_event, value: unknown) => {
  ready(() => {
    const list = document.getElementById("turns");
    if (list instanceof HTMLOListElement) renderMessageCloud(list, value);
  });
});
