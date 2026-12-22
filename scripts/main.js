const MODULE_ID = "camera-tweaks";
const STYLE_ID = `${MODULE_ID}-own-camera`;

const get = (key) => game.settings.get(MODULE_ID, key);
const ownCameraHidden = () => get("ownCameraButton") && get("ownCameraHidden");

Hooks.once("init", () => {
  const register = (key, scope, defaultValue, onChange, config = true) => {
    game.settings.register(MODULE_ID, key, {
      name: `${MODULE_ID}.settings.${key}.name`,
      hint: `${MODULE_ID}.settings.${key}.hint`,
      scope,
      config,
      type: Boolean,
      default: defaultValue,
      onChange
    });
  };

  register("hideMicIcon", "world", true, applyMicIcon);
  register("ownCameraButton", "client", true, () => {
    applyOwnCamera();
    refreshControls();
  });
  register("fullscreenButton", "client", true, refreshControls);
  // Remembers the button state between reloads.
  register("ownCameraHidden", "client", false, applyOwnCamera, false);
});

Hooks.once("ready", () => {
  applyMicIcon();
  applyOwnCamera();
  // Keep the button in sync when fullscreen is left with Esc.
  document.addEventListener("fullscreenchange", refreshControls);
});

Hooks.on("getSceneControlButtons", (controls) => {
  const tools = controls.tokens?.tools;
  if (!tools) return;

  if (get("ownCameraButton")) {
    tools.cameraTweaksOwnCamera = {
      name: "cameraTweaksOwnCamera",
      title: `${MODULE_ID}.controls.ownCamera`,
      icon: "fa-solid fa-video-slash",
      order: Object.keys(tools).length,
      toggle: true,
      active: get("ownCameraHidden"),
      onChange: (_event, active) => game.settings.set(MODULE_ID, "ownCameraHidden", active)
    };
  }

  if (get("fullscreenButton")) {
    tools.cameraTweaksFullscreen = {
      name: "cameraTweaksFullscreen",
      title: `${MODULE_ID}.controls.fullscreen`,
      icon: "fa-solid fa-expand",
      order: Object.keys(tools).length,
      toggle: true,
      active: !!document.fullscreenElement,
      onChange: (_event, active) => setFullscreen(active)
    };
  }
});

function refreshControls() {
  ui.controls?.render({ reset: true });
}

function applyMicIcon() {
  document.body.classList.toggle("camera-tweaks-hide-mic", get("hideMicIcon"));
}

/** A stylesheet rule survives camera dock re-renders, unlike an inline style on the frame. */
function applyOwnCamera() {
  document.getElementById(STYLE_ID)?.remove();
  if (!ownCameraHidden()) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `.camera-view[data-user="${game.user.id}"] { display: none !important; }`;
  document.head.append(style);
}

async function setFullscreen(active) {
  try {
    if (active) await document.documentElement.requestFullscreen();
    else if (document.fullscreenElement) await document.exitFullscreen();
  } catch (err) {
    console.warn(`${MODULE_ID} | Could not change fullscreen mode.`, err);
    refreshControls();
  }
}
