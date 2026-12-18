const ai = document.querySelector("#ai");
const games = document.querySelector("#games");
const menu = document.querySelector("#menu");
const dock = document.querySelector(".dock");
const routes = [...document.querySelectorAll('[aria-label="Portfolio"] a')];
const shortcuts = [...menu.querySelectorAll("a")];
const sections = shortcuts.map((a) => document.querySelector(a.hash));
const header = document.querySelector("header");
const actions = document.querySelector(".actions");

function highlight() {
  let current = sections
    .filter(
      (section) =>
        section.getBoundingClientRect().top <= header.offsetHeight + 80,
    )
    .pop();
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3)
    current = sections.at(-1);
  menu
    .querySelector("summary")
    .classList.toggle(
      "current",
      Boolean(
        current &&
        (current.id !== "projects" ||
          matchMedia("(max-width: 47.99rem)").matches),
      ),
    );
  for (const link of [...shortcuts, actions.querySelector("a")]) {
    if (current && link.hash === "#" + current.id)
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
const returnLink = document.querySelector("#return-ai");
const gameMessage = document.querySelector("#game-message");
// Keep the current tab's fragment when skipping the shared navigation.
document.querySelector(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  document.querySelector("#content").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
});
let session;
async function enterGame(signal) {
  gameMessage.hidden = false;
  gameMessage.textContent = "Loading the rune gate…";
  try {
    const game = await import("./game/runes.js");
    if (signal.aborted) return;
    await game.prepare();
    if (signal.aborted || games.hidden || location.hash !== "#games") return;
    gameMessage.hidden = true;
    game.play(games, signal);
  } catch (error) {
    if (signal.aborted) return;
    gameMessage.hidden = false;
    gameMessage.textContent = "The game couldn’t load. Refresh the page to try again.";
    console.error(error);
  }
}
function route() {
  session?.abort();
  const playing = location.hash === "#games";
  const active = routes[Number(playing)];
  const section = sections.find((el) => "#" + el.id === location.hash);
  if (
    [playing ? ai : games, playing ? actions : returnLink, dock].some((el) =>
      el.contains(document.activeElement),
    )
  )
    active.focus({ preventScroll: true });
  menu.open = false;
  ai.hidden = dock.hidden = actions.hidden = playing;
  games.hidden = !playing;
  returnLink.hidden = !playing;
  if (playing) {
    session = new AbortController();
    enterGame(session.signal);
  }
  routes.forEach((a) =>
    a === active
      ? a.setAttribute("aria-current", "page")
      : a.removeAttribute("aria-current"),
  );
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView();
  } else if (location.hash !== "#content")
    scrollTo({ top: 0, behavior: "instant" });
  highlight();
}
const choices = document.querySelector(".switch");
const cases = [...document.querySelectorAll(".case")];
function selectProject(index) {
  cases.forEach((item, i) => {
    item.hidden = i !== index;
    choices.children[i].setAttribute("aria-pressed", String(i === index));
  });
}
choices
  .querySelectorAll("button")
  .forEach((button, i) =>
    button.addEventListener("click", () => selectProject(i)),
  );
selectProject(0);
choices.hidden = false;
window.addEventListener("hashchange", route);
window.addEventListener("scroll", highlight, { passive: true });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target) || e.target.closest("#menu a"))
    menu.open = false;
});
menu.addEventListener("focusout", (e) => {
  if (!menu.contains(e.relatedTarget)) menu.open = false;
});
route();
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add("enter");
        observer.unobserve(entry.target);
      }
  });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}
const topLink = document.querySelector(".up");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") topLink.classList.add("dismiss");
});
for (const event of ["focus", "pointerenter"]) {
  topLink.addEventListener(event, () => topLink.classList.remove("dismiss"));
}
