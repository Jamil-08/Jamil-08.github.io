const siteWindow = document.querySelector("#site-window");
const desktopMessage = document.querySelector("#desktop-message");
const startButton = document.querySelector(".start-button");
const startMenu = document.querySelector("#start-menu");
const clock = document.querySelector("#clock");

function setStartMenuOpen(isOpen) {
  startMenu.hidden = !isOpen;
  startButton.setAttribute("aria-expanded", String(isOpen));
}

function restoreWindow() {
  siteWindow.classList.remove("is-minimized", "is-closed");
  desktopMessage.hidden = true;
}

document.querySelectorAll("[data-window-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.windowAction;
    setStartMenuOpen(false);

    if (action === "minimize") {
      siteWindow.classList.add("is-minimized");
    } else if (action === "maximize") {
      siteWindow.classList.toggle("is-maximized");
    } else if (action === "close") {
      siteWindow.classList.add("is-closed");
      desktopMessage.hidden = false;
    } else {
      restoreWindow();
    }
  });
});

startButton.addEventListener("click", () => {
  setStartMenuOpen(startMenu.hidden);
});

document.addEventListener("click", (event) => {
  if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) {
    setStartMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setStartMenuOpen(false);
  }
});

startMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => setStartMenuOpen(false));
});

function updateClock() {
  clock.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

updateClock();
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

window.addEventListener("scroll", updateActiveNav, { passive: true });
window.addEventListener("resize", updateActiveNav);
updateActiveNav();
