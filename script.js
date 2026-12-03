const siteWindow = document.querySelector("#site-window");
const desktop = document.querySelector("#home");
const desktopMessage = document.querySelector("#desktop-message");
const startButton = document.querySelector(".start-button");
const startMenu = document.querySelector("#start-menu");
const taskbar = document.querySelector(".taskbar");
const taskbarApps = document.querySelector(".taskbar-apps");
const shutdownConfirm = document.querySelector("#shutdown-confirm");
const shutdownScreen = document.querySelector("#shutdown-screen");
const monitorScreen = document.querySelector(".monitor-screen-anchor");
const shutdownStatus = document.querySelector("#shutdown-status");
const shutdownSafe = document.querySelector("#shutdown-safe");
const virusSimulation = document.querySelector("#virus-simulation");
const virusPopupStage = document.querySelector("#virus-popups");
const virusCrashCard = document.querySelector("#virus-crash-card");
const powerOnButton = document.querySelector("#power-on-button");
const sceneHeading = document.querySelector(".scene-heading");
const sceneEyebrow = document.querySelector("#scene-eyebrow");
const sceneFootnote = document.querySelector("#scene-footnote");
const switchHint = document.querySelector("#switch-hint");
const clock = document.querySelector("#clock");
const virusResetButton = document.querySelector("#virus-reset-button");
const wallpaperButtons = [...document.querySelectorAll("[data-wallpaper]")];
const wallpaperStatus = document.querySelector("#wallpaper-status");
const wallpaperStorageKey = "jamil-desktop-wallpaper";
const gamesLibrary = document.querySelector("#games-library");
const gamePanels = [...document.querySelectorAll("[data-game-panel]")].map((panel) => ({
  id: panel.dataset.gamePanel,
  panel,
  frame: panel.querySelector("iframe"),
}));
const windows = [...document.querySelectorAll(".window[data-window-id]")];
const windowsById = new Map(windows.map((appWindow) => [appWindow.dataset.windowId, appWindow]));
const closeTimers = new Map();
const savedWindowBounds = new WeakMap();
let activeWindowId = "";
let highestWindowOrder = 6;
let shutdownTimer;
let bootTimer;
let virusPopupTimer;
let virusSimulationActive = false;
let draggedWindow;

function isVisible(appWindow) {
  return !appWindow.hidden
    && !appWindow.classList.contains("is-minimized")
    && !appWindow.classList.contains("is-closed")
    && !appWindow.classList.contains("is-closing");
}

function setStartMenuOpen(isOpen) {
  startMenu.hidden = !isOpen;
  startButton.setAttribute("aria-expanded", String(isOpen));
}

function updateMaximizeButton(appWindow) {
  const maximizeButton = appWindow.querySelector('[data-window-action="maximize"]');
  if (!maximizeButton) return;

  const isMaximized = appWindow.classList.contains("is-maximized");
  maximizeButton.textContent = isMaximized ? "❐" : "□";
  maximizeButton.setAttribute("aria-label", isMaximized ? "Restore window" : "Maximize window");
}

function getWindowBounds(appWindow) {
  const { left, top, width, height } = appWindow.getBoundingClientRect();
  return { left, top, width, height };
}

function setWindowBounds(appWindow, bounds) {
  appWindow.style.position = "fixed";
  appWindow.style.left = `${bounds.left}px`;
  appWindow.style.top = `${bounds.top}px`;
  appWindow.style.right = "auto";
  appWindow.style.bottom = "auto";
  appWindow.style.width = `${bounds.width}px`;
  appWindow.style.margin = "0";
}

function clearWindowBounds(appWindow) {
  ["position", "left", "top", "right", "bottom", "width", "margin"].forEach((property) => {
    appWindow.style.removeProperty(property);
  });
}

function toggleWindowMaximize(appWindow) {
  if (appWindow.classList.contains("is-maximized")) {
    const bounds = savedWindowBounds.get(appWindow);
    appWindow.classList.remove("is-maximized");
    if (bounds) setWindowBounds(appWindow, bounds);
  } else {
    savedWindowBounds.set(appWindow, getWindowBounds(appWindow));
    clearWindowBounds(appWindow);
    appWindow.classList.add("is-maximized");
  }
  updateMaximizeButton(appWindow);
  focusWindow(appWindow);
}

function updateTaskbarButton(appWindow) {
  const windowId = appWindow.dataset.windowId;
  let taskbarButton = taskbarApps.querySelector(`[data-taskbar-app="${windowId}"]`);

  if (appWindow.hidden || appWindow.classList.contains("is-closed")) {
    taskbarButton?.remove();
    return;
  }

  if (!taskbarButton) {
    taskbarButton = document.createElement("button");
    taskbarButton.className = "taskbar-app";
    taskbarButton.type = "button";
    taskbarButton.dataset.taskbarApp = windowId;
    taskbarButton.addEventListener("click", () => {
      const target = windowsById.get(windowId);
      if (!target) return;
      if (isVisible(target) && activeWindowId === windowId) {
        minimizeWindow(target);
      } else {
        openApp(windowId);
      }
    });

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = appWindow.querySelector(".titlebar-mark")?.textContent || "▣";
    taskbarButton.append(icon, document.createTextNode(` ${appWindow.querySelector(".window-title span:last-child")?.textContent || windowId}`));
    taskbarApps.append(taskbarButton);
  }

  taskbarButton.classList.toggle("is-active", activeWindowId === windowId && isVisible(appWindow));
  taskbarButton.setAttribute("aria-pressed", String(activeWindowId === windowId && isVisible(appWindow)));
}

function focusWindow(appWindow) {
  activeWindowId = appWindow.dataset.windowId;
  highestWindowOrder += 1;
  appWindow.style.zIndex = String(highestWindowOrder);
  windows.forEach(updateTaskbarButton);
}

function findVisibleWindow() {
  return windows
    .filter(isVisible)
    .sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0];
}

function updateActiveWindow() {
  const nextWindow = findVisibleWindow();
  if (nextWindow) {
    focusWindow(nextWindow);
    return;
  }
  activeWindowId = "";
  windows.forEach(updateTaskbarButton);
}

function openApp(windowId) {
  const appWindow = windowsById.get(windowId);
  if (!appWindow) return;

  setStartMenuOpen(false);
  desktopMessage.hidden = true;
  window.clearTimeout(closeTimers.get(appWindow));
  appWindow.hidden = false;
  appWindow.classList.remove("is-minimized", "is-closed", "is-closing");
  appWindow.classList.remove("is-opening");
  void appWindow.offsetWidth;
  appWindow.classList.add("is-opening");
  window.setTimeout(() => appWindow.classList.remove("is-opening"), 280);
  updateMaximizeButton(appWindow);
  focusWindow(appWindow);
}

function showGamesLibrary() {
  gamePanels.forEach(({ panel, frame }) => {
    frame.removeAttribute("src");
    panel.hidden = true;
  });
  gamesLibrary.hidden = false;
}

function launchGame(gameId) {
  const gameView = gamePanels.find(({ id }) => id === gameId);
  if (!gameView || !gameView.frame) {
    throw new Error(`Unknown game "${gameId}".`);
  }

  gamesLibrary.hidden = true;
  gamePanels.forEach(({ panel, frame }) => {
    if (panel !== gameView.panel) {
      frame.removeAttribute("src");
      panel.hidden = true;
    }
  });
  gameView.panel.hidden = false;
  if (!gameView.frame.hasAttribute("src")) {
    gameView.frame.addEventListener("load", () => gameView.frame.focus(), { once: true });
    gameView.frame.src = gameView.frame.dataset.src;
  } else {
    gameView.frame.focus();
  }
}

function finishClose(appWindow) {
  if (appWindow.classList.contains("is-maximized")) {
    const bounds = savedWindowBounds.get(appWindow);
    if (bounds) setWindowBounds(appWindow, bounds);
  }
  appWindow.classList.remove("is-closing", "is-maximized", "is-minimized");
  if (appWindow === siteWindow) {
    appWindow.classList.add("is-closed");
    desktopMessage.hidden = findVisibleWindow() !== undefined;
  } else {
    appWindow.hidden = true;
  }
  updateTaskbarButton(appWindow);
  updateActiveWindow();
}

function closeWindow(appWindow) {
  if (appWindow.id === "games-app") showGamesLibrary();
  window.clearTimeout(closeTimers.get(appWindow));
  appWindow.classList.remove("is-opening");
  appWindow.classList.add("is-closing");
  closeTimers.set(appWindow, window.setTimeout(() => finishClose(appWindow), 170));
}

function minimizeWindow(appWindow) {
  if (appWindow.id === "games-app") showGamesLibrary();
  appWindow.classList.remove("is-opening");
  appWindow.classList.add("is-minimized");
  updateTaskbarButton(appWindow);
  updateActiveWindow();
}

function prepareClosedDesktop() {
  showGamesLibrary();
  windows.forEach((appWindow) => {
    appWindow.classList.remove("is-closing", "is-minimized", "is-closed", "is-maximized", "is-opening");
    appWindow.hidden = true;
    updateMaximizeButton(appWindow);
    updateTaskbarButton(appWindow);
  });
  clearWindowBounds(siteWindow);
  savedWindowBounds.delete(siteWindow);
  desktopMessage.hidden = true;
  activeWindowId = "";
  setStartMenuOpen(false);
}

function restoreDesktop() {
  window.clearTimeout(shutdownTimer);
  window.clearTimeout(bootTimer);
  prepareClosedDesktop();
  desktop.classList.remove("is-powered-off", "is-starting");
  window.scrollTo({ top: 0, behavior: "instant" });
  shutdownScreen.hidden = true;
  shutdownScreen.classList.remove("is-restarting", "is-booting", "is-desktop", "is-shutdown", "is-zooming-in", "is-zooming-out", "is-virus-crash");
  shutdownScreen.style.removeProperty("--monitor-zoom");
  shutdownScreen.style.removeProperty("--monitor-x");
  shutdownScreen.style.removeProperty("--monitor-y");
  powerOnButton.disabled = false;
  sceneEyebrow.textContent = "POWERING DOWN";
  sceneHeading.textContent = "Good night, Macintosh.";
  shutdownStatus.textContent = "The room is quiet. Your Macintosh II is ready for its next boot.";
  shutdownSafe.textContent = "It is now safe to turn off your Macintosh II.";
  sceneFootnote.textContent = "The power switch is right beside the machine. Give it a press when you're ready.";
  switchHint.textContent = "PRESS TO POWER ON";
}

document.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;

  const titlebar = event.target.closest(".titlebar");
  const appWindow = titlebar?.closest(".window[data-window-id]");
  if (
    !appWindow
    || appWindow.classList.contains("is-maximized")
    || event.target.closest("button, a, input, select, textarea")
  ) return;

  const bounds = getWindowBounds(appWindow);
  setWindowBounds(appWindow, bounds);
  savedWindowBounds.set(appWindow, bounds);
  draggedWindow = {
    appWindow,
    titlebar,
    pointerId: event.pointerId,
    pointerX: event.clientX,
    pointerY: event.clientY,
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height,
  };
  appWindow.classList.add("is-dragging");
  if (typeof titlebar.setPointerCapture === "function") {
    titlebar.setPointerCapture(event.pointerId);
  }
  event.preventDefault();
});

document.addEventListener("pointermove", (event) => {
  if (!draggedWindow || event.pointerId !== draggedWindow.pointerId) return;

  const maxLeft = Math.max(0, window.innerWidth - draggedWindow.width);
  const maxTop = Math.max(0, window.innerHeight - taskbar.getBoundingClientRect().height - draggedWindow.height);
  const left = Math.min(maxLeft, Math.max(0, draggedWindow.left + event.clientX - draggedWindow.pointerX));
  const top = Math.min(maxTop, Math.max(0, draggedWindow.top + event.clientY - draggedWindow.pointerY));
  draggedWindow.appWindow.style.left = `${left}px`;
  draggedWindow.appWindow.style.top = `${top}px`;
  savedWindowBounds.set(draggedWindow.appWindow, {
    left,
    top,
    width: draggedWindow.width,
    height: draggedWindow.height,
  });
});

function finishWindowDrag(event) {
  if (!draggedWindow || event.pointerId !== draggedWindow.pointerId) return;
  draggedWindow.appWindow.classList.remove("is-dragging");
  if (
    typeof draggedWindow.titlebar.hasPointerCapture === "function"
    && draggedWindow.titlebar.hasPointerCapture(event.pointerId)
  ) {
    draggedWindow.titlebar.releasePointerCapture(event.pointerId);
  }
  draggedWindow = undefined;
}

document.addEventListener("pointerup", finishWindowDrag);
document.addEventListener("pointercancel", finishWindowDrag);

document.addEventListener("click", (event) => {
  const virusLauncher = event.target.closest("[data-trigger-virus]");
  if (virusLauncher) {
    startVirusSimulation();
    return;
  }

  const wallpaperButton = event.target.closest("[data-wallpaper]");
  if (wallpaperButton) {
    applyWallpaper(wallpaperButton.dataset.wallpaper);
    return;
  }

  const gameLauncher = event.target.closest("[data-launch-game]");
  if (gameLauncher) {
    launchGame(gameLauncher.dataset.launchGame);
    return;
  }

  const showGamesButton = event.target.closest("[data-show-games]");
  if (showGamesButton) {
    showGamesLibrary();
    return;
  }

  const openButton = event.target.closest("[data-open-app]");
  if (openButton) {
    openApp(openButton.dataset.openApp);
    return;
  }

  const taskbarRestore = event.target.closest("[data-window-action='restore']");
  if (taskbarRestore) {
    openApp("home");
    return;
  }

  const control = event.target.closest("[data-window-action]");
  if (control) {
    const appWindow = control.closest(".window");
    if (!appWindow) return;

    const action = control.dataset.windowAction;
    if (action === "minimize") {
      minimizeWindow(appWindow);
    } else if (action === "maximize") {
      toggleWindowMaximize(appWindow);
    } else if (action === "close") {
      closeWindow(appWindow);
    }
    return;
  }

  if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) {
    setStartMenuOpen(false);
  }
});

startButton.addEventListener("click", () => {
  setStartMenuOpen(startMenu.hidden);
});

document.querySelector("#shutdown-menu-item").addEventListener("click", () => {
  setStartMenuOpen(false);
  shutdownConfirm.hidden = false;
  document.querySelector("#confirm-shutdown").focus();
});

function cancelShutdown() {
  shutdownConfirm.hidden = true;
  document.querySelector("#shutdown-menu-item").focus();
}

document.querySelector("#cancel-shutdown").addEventListener("click", cancelShutdown);
document.querySelector("#cancel-shutdown-button").addEventListener("click", cancelShutdown);

function showWebsiteMaximized() {
  showGamesLibrary();
  windows.forEach((appWindow) => {
    if (appWindow === siteWindow) {
      clearWindowBounds(appWindow);
      savedWindowBounds.delete(appWindow);
      appWindow.hidden = false;
      appWindow.classList.remove("is-minimized", "is-closed", "is-closing");
      appWindow.classList.add("is-maximized");
      appWindow.scrollTop = 0;
      updateMaximizeButton(appWindow);
    } else {
      appWindow.classList.remove("is-minimized", "is-closed", "is-closing", "is-maximized");
      appWindow.hidden = true;
    }
    updateTaskbarButton(appWindow);
  });
  desktopMessage.hidden = true;
  window.scrollTo({ top: 0, behavior: "instant" });
  focusWindow(siteWindow);
}

function setMonitorZoomVariables() {
  const screenBounds = monitorScreen.getBoundingClientRect();
  const zoom = Math.max(window.innerWidth / screenBounds.width, window.innerHeight / screenBounds.height);
  const offsetX = (window.innerWidth - screenBounds.width * zoom) / 2 - screenBounds.left * zoom;
  const offsetY = (window.innerHeight - screenBounds.height * zoom) / 2 - screenBounds.top * zoom;
  shutdownScreen.style.setProperty("--monitor-zoom", zoom.toString());
  shutdownScreen.style.setProperty("--monitor-x", `${offsetX}px`);
  shutdownScreen.style.setProperty("--monitor-y", `${offsetY}px`);
}

function createVirusPopup() {
  const popupAds = [
    {
      title: "FLOPPY MART · WEEKEND DEAL",
      badge: "2 FOR 1",
      icon: "★",
      message: "Back up your memories the old-fashioned way. Neon colors included!",
      action: "SHOP FLOPPIES",
    },
    {
      title: "DREAM SODA · NEW FLAVOR",
      badge: "TOTALLY FIZZY",
      icon: "✦",
      message: "A refreshing taste sensation, brought to you by questionable pixels.",
      action: "TASTE THE HYPE",
    },
    {
      title: "PIXEL PALACE · GRAND OPENING",
      badge: "ARCADE FUN",
      icon: "8",
      message: "Spend all weekend chasing high scores. Tokens sold separately!",
      action: "PLAY A ROUND",
    },
    {
      title: "DIAL-UP DELUXE",
      badge: "LIGHTNING-ish FAST",
      icon: "☎",
      message: "Surf the information superhighway at a nostalgic 56K!",
      action: "CONNECT NOW",
    },
    {
      title: "PET ROCK EMPORIUM",
      badge: "LOW MAINTENANCE",
      icon: "◆",
      message: "Meet your new best friend. No batteries, updates, or feeding required.",
      action: "MEET THE ROCK",
    },
    {
      title: "SUPER SAVINGS WAREHOUSE",
      badge: "ONE DAY ONLY",
      icon: "$",
      message: "Unbelievable bargains on entirely imaginary products!",
      action: "SEE THE DEALS",
    },
  ];
  const themes = ["rose", "lemon", "aqua", "lilac", "mint", "orange"];
  const ad = popupAds[Math.floor(Math.random() * popupAds.length)];
  const popup = document.createElement("article");
  popup.className = "virus-popup";
  popup.dataset.theme = themes[Math.floor(Math.random() * themes.length)];
  popup.setAttribute("role", "group");

  const titlebar = document.createElement("header");
  titlebar.className = "virus-popup-titlebar";
  const title = document.createElement("span");
  title.textContent = ad.title;
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close fake pop-up");
  closeButton.textContent = "×";
  closeButton.addEventListener("click", () => popup.remove());
  titlebar.append(title, closeButton);

  const body = document.createElement("div");
  body.className = "virus-popup-body";
  const icon = document.createElement("span");
  icon.className = "virus-popup-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = ad.icon;
  const copy = document.createElement("div");
  copy.className = "virus-popup-copy";
  const badge = document.createElement("strong");
  badge.textContent = ad.badge;
  const message = document.createElement("p");
  message.textContent = ad.message;
  copy.append(badge, message);
  body.append(icon, copy);

  const footer = document.createElement("div");
  footer.className = "virus-popup-footer";
  const adButton = document.createElement("button");
  adButton.type = "button";
  adButton.textContent = ad.action;
  adButton.addEventListener("click", () => popup.remove());
  footer.append(adButton);

  popup.append(titlebar, body, footer);
  virusPopupStage.append(popup);

  const maxLeft = Math.max(0, virusPopupStage.clientWidth - popup.offsetWidth);
  const maxTop = Math.max(0, virusPopupStage.clientHeight - popup.offsetHeight);
  popup.style.left = `${Math.floor(Math.random() * (maxLeft + 1))}px`;
  popup.style.top = `${Math.floor(Math.random() * (maxTop + 1))}px`;
}

function stopVirusSimulation() {
  window.clearTimeout(virusPopupTimer);
  virusPopupTimer = undefined;
  virusSimulationActive = false;
  virusSimulation.hidden = true;
  virusSimulation.classList.remove("is-crashed");
  virusCrashCard.hidden = true;
  virusPopupStage.replaceChildren();

  const gamesApp = windowsById.get("games");
  if (gamesApp && isVisible(gamesApp)) focusWindow(gamesApp);
}

function finishVirusShutdown() {
  window.clearTimeout(virusPopupTimer);
  virusPopupTimer = undefined;
  virusSimulationActive = false;
  virusSimulation.hidden = true;
  virusSimulation.classList.remove("is-crashed");
  virusCrashCard.hidden = true;
  virusPopupStage.replaceChildren();
  shutdownConfirm.hidden = true;
  shutdownScreen.classList.remove("is-restarting", "is-booting", "is-desktop", "is-shutdown", "is-zooming-in", "is-zooming-out");
  sceneEyebrow.textContent = "RESETTING";
  sceneHeading.textContent = "Restarting your computer.";
  shutdownStatus.textContent = "The simulated system is shutting down before it restarts.";
  shutdownSafe.textContent = "The computer will boot automatically in a moment.";
  sceneFootnote.textContent = "This is only a page animation.";
  switchHint.textContent = "SHUTTING DOWN";
  shutdownScreen.hidden = false;
  shutdownSafe.hidden = false;
  showWebsiteMaximized();
  setMonitorZoomVariables();
  shutdownScreen.classList.add("is-zooming-out");

  const transitionDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300;
  shutdownTimer = window.setTimeout(() => {
    shutdownScreen.classList.remove("is-zooming-out");
    shutdownScreen.classList.add("is-shutdown");
    desktop.classList.add("is-powered-off");
    shutdownStatus.textContent = "Reset complete. Starting up Macintosh II...";
    switchHint.textContent = "RESETTING";
    shutdownTimer = window.setTimeout(startBootSequence, 700);
  }, transitionDuration);
}

function startVirusSimulation() {
  if (virusSimulationActive) return;

  virusSimulationActive = true;
  setStartMenuOpen(false);
  virusPopupStage.replaceChildren();
  virusCrashCard.hidden = true;
  virusSimulation.classList.remove("is-crashed");
  virusSimulation.hidden = false;

  let popupCount = 0;
  const spawnNextPopup = () => {
    if (!virusSimulationActive) return;
    if (popupCount === 14) {
      virusSimulation.classList.add("is-crashed");
      virusCrashCard.hidden = false;
      virusPopupTimer = undefined;
      return;
    }

    createVirusPopup();
    popupCount += 1;
    virusPopupTimer = window.setTimeout(spawnNextPopup, 330);
  };
  spawnNextPopup();
}

function returnToDesktop() {
  prepareClosedDesktop();
  desktop.classList.remove("is-powered-off");
  desktop.classList.add("is-starting");
  setMonitorZoomVariables();
  sceneEyebrow.textContent = "YOUR DESKTOP";
  sceneHeading.textContent = "Your computer is ready.";
  shutdownStatus.textContent = "The desktop is ready. Choose an app to open.";
  shutdownSafe.textContent = "Your apps are waiting on the desktop.";
  sceneFootnote.textContent = "Click a desktop icon to open an app.";
  shutdownScreen.classList.remove("is-desktop", "is-shutdown", "is-zooming-out");
  shutdownScreen.classList.add("is-zooming-in");
  bootTimer = window.setTimeout(restoreDesktop, 1300);
}

function startBootSequence() {
  window.clearTimeout(shutdownTimer);
  window.clearTimeout(bootTimer);
  powerOnButton.disabled = true;
  shutdownScreen.classList.remove("is-zooming-in", "is-zooming-out", "is-shutdown", "is-virus-crash");
  shutdownScreen.classList.add("is-booting");
  sceneEyebrow.textContent = "STARTING UP";
  sceneHeading.textContent = "The little Macintosh is waking up.";
  shutdownStatus.textContent = "The CRT flickers on. Reading the system disk...";
  shutdownSafe.textContent = "Starting up Macintosh II...";
  sceneFootnote.textContent = "The hard disk is starting up. Just a moment...";
  switchHint.textContent = "STARTING UP";

  bootTimer = window.setTimeout(() => {
    if (shutdownScreen.hidden) return;
    shutdownScreen.classList.remove("is-booting");
    shutdownScreen.classList.add("is-desktop");
    sceneEyebrow.textContent = "SYSTEM READY";
    sceneHeading.textContent = "Welcome back, Macintosh.";
    shutdownStatus.textContent = "The Macintosh II desktop is ready.";
    shutdownSafe.textContent = "Welcome to the Macintosh II desktop.";
    sceneFootnote.textContent = "The desktop will be ready in a moment...";
    switchHint.textContent = "SYSTEM READY";
    bootTimer = window.setTimeout(returnToDesktop, 1000);
  }, 2300);
}

document.querySelector("#confirm-shutdown").addEventListener("click", () => {
  const isRestart = document.querySelector('input[name="shutdown-choice"]:checked').value === "restart";
  shutdownConfirm.hidden = true;
  shutdownScreen.classList.remove("is-restarting", "is-booting", "is-desktop", "is-shutdown", "is-zooming-in", "is-zooming-out");
  powerOnButton.disabled = true;
  sceneEyebrow.textContent = isRestart ? "RESTARTING" : "POWERING DOWN";
  sceneHeading.textContent = isRestart ? "One moment, Macintosh." : "Good night, Macintosh.";
  shutdownStatus.textContent = isRestart
    ? "Restart requested. Your Macintosh II is powering down."
    : "Your Macintosh II is shutting down.";
  shutdownSafe.textContent = isRestart ? "Restarting Macintosh II..." : "It is now safe to turn off your Macintosh II.";
  sceneFootnote.textContent = isRestart
    ? "The startup sequence will begin in a moment..."
    : "Press the power switch when you're ready to start it again.";
  switchHint.textContent = "SHUTTING DOWN";
  shutdownScreen.hidden = false;
  shutdownSafe.hidden = false;
  showWebsiteMaximized();
  setMonitorZoomVariables();
  shutdownScreen.classList.add("is-zooming-out");

  const transitionDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300;
  shutdownTimer = window.setTimeout(() => {
    shutdownScreen.classList.remove("is-zooming-out");
    shutdownScreen.classList.add("is-shutdown");
    powerOnButton.disabled = false;
    switchHint.textContent = isRestart ? "RESTARTING" : "PRESS TO POWER ON";
    shutdownStatus.textContent = isRestart
      ? "Restart requested. Your Macintosh II is powering down."
      : "The room is quiet. Your Macintosh II is ready for its next boot.";

    if (isRestart) shutdownTimer = window.setTimeout(startBootSequence, 900);
  }, transitionDuration);
});

powerOnButton.addEventListener("click", startBootSequence);
virusResetButton.addEventListener("click", finishVirusShutdown);
document.querySelector("[data-cancel-virus]").addEventListener("click", stopVirusSimulation);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (virusSimulationActive) {
      stopVirusSimulation();
      return;
    }
    setStartMenuOpen(false);
    if (!shutdownConfirm.hidden) cancelShutdown();
  }
});

function updateClock() {
  clock.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

function applyWallpaper(wallpaperId, savePreference = true) {
  const selectedButton = wallpaperButtons.find((button) => button.dataset.wallpaper === wallpaperId);
  if (!selectedButton) {
    throw new Error(`Unknown wallpaper "${wallpaperId}".`);
  }

  desktop.classList.remove(...wallpaperButtons.map((button) => `wallpaper-${button.dataset.wallpaper}`));
  desktop.classList.add(`wallpaper-${wallpaperId}`);
  wallpaperButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button === selectedButton));
  });

  const wallpaperName = selectedButton.querySelector("strong").textContent;
  wallpaperStatus.textContent = `${wallpaperName} is active.`;
  if (!savePreference) return;

  try {
    window.localStorage.setItem(wallpaperStorageKey, wallpaperId);
  } catch (error) {
    console.warn("Could not save the selected desktop wallpaper.", error);
    wallpaperStatus.textContent = `${wallpaperName} is active, but this browser could not save the choice.`;
  }
}

function initializeWallpaper() {
  let savedWallpaper;
  try {
    savedWallpaper = window.localStorage.getItem(wallpaperStorageKey);
  } catch (error) {
    console.warn("Could not restore the saved desktop wallpaper.", error);
    applyWallpaper("teal", false);
    wallpaperStatus.textContent = "The classic wallpaper is active; this browser could not restore a saved choice.";
    return;
  }

  const isSavedWallpaperAvailable = wallpaperButtons.some((button) => button.dataset.wallpaper === savedWallpaper);
  if (savedWallpaper && !isSavedWallpaperAvailable) {
    console.warn(`Saved desktop wallpaper "${savedWallpaper}" is unavailable.`);
  }
  applyWallpaper(isSavedWallpaperAvailable ? savedWallpaper : "teal", false);
}

updateClock();
initializeWallpaper();
window.setInterval(updateClock, 30_000);

const navLinks = document.querySelectorAll(".nav-link[href^='#']");
const sections = document.querySelectorAll("#home, #about, #projects");

function updateActiveNav() {
  const activationLine = window.innerHeight * 0.35;
  const atPageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const activeSection = atPageBottom
    ? sections[2]
    : [...sections].slice(1).reverse().find((section) => (
      section.getBoundingClientRect().top <= activationLine
    )) || sections[0];

  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.hash === `#${activeSection.id}`);
  });
}

windows.forEach((appWindow) => {
  appWindow.addEventListener("pointerdown", () => {
    if (isVisible(appWindow)) focusWindow(appWindow);
  });
});

window.addEventListener("scroll", updateActiveNav, { passive: true });
window.addEventListener("resize", updateActiveNav);
updateActiveNav();
windows.forEach(updateTaskbarButton);
