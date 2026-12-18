const art = {};
let loading;

export function prepare() {
  // Share one load across fast route changes. Only the current route mounts the game.
  return (loading ??= Promise.all([
    new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("./runes.css", import.meta.url);
      link.onload = resolve;
      link.onerror = reject;
      document.head.append(link);
    }),
    ...["gate", "ranger", "rune"].map((name) => {
      const image = new Image();
      image.src = new URL("./" + name + ".png", import.meta.url);
      art[name] = image;
      return image.decode();
    }),
  ]));
}

const blocks = [
  [0, 0],
  [1, 2],
  [3, 3],
  [5, 2],
  [6, 0],
];
const moves = { Up: [0, -1], Left: [-1, 0], Down: [0, 1], Right: [1, 0] };
const start = () => ({ x: 0, y: 2, found: new Set() });
let state = start();

function draw(ctx) {
  const count = state.found.size;
  ctx.drawImage(art.gate, 0, 0);
  const box = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  // Five parts of the portfolio in the gate, drawn at the sprite's native resolution.
  const ink = "#082D28",
    ice = "#36E2CF";
  if (count >= 1) {
    box(61, 36, 39, 28, "#F2FFF8");
    box(61, 36, 39, 5, ice);
    box(63, 38, 8, 1, ink);
    box(90, 38, 8, 1, ink);
  }
  if (count >= 2) box(64, 44, 26, 4, ink);
  if (count >= 3) box(64, 50, 14, 2, "#0E5041");
  if (count >= 4) box(64, 55, 14, 6, "#FFBF58");
  if (count === blocks.length) {
    box(81, 50, 16, 11, ink);
    box(87, 50, 4, 11, ice);
    box(81, 54, 16, 2, ice);
    ctx.drawImage(art.ranger, 85, 69);
    return;
  }
  blocks.forEach(([x, y], i) => {
    if (!state.found.has(i)) ctx.drawImage(art.rune, 22 + x * 18, 42 + y * 15);
  });
  ctx.drawImage(art.ranger, 20 + state.x * 18, 40 + state.y * 15);
}

function direction(name) {
  return `<button type="button" data-move="${name}" aria-label="Move ${name.toLowerCase()}">
    <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <g transform="rotate(${{ Up: 0, Left: 270, Right: 90, Down: 180 }[name]} 12 12)"><path d="M12 21V3M4 11L12 3L20 11"/></g>
    </svg><span role="tooltip">Move ${name.toLowerCase()}</span>
  </button>`;
}

export function play(host, signal) {
  const game = document.createElement("div");
  game.className = "runes";
  game.innerHTML = `
    <div class="instructions">
      <p id="goal">Gather five rune blocks to restore the page. Select the scene and use arrow keys, or tap the arrows below.</p>
      <p role="status" aria-atomic="true" class="count"></p>
      <progress aria-label="Blocks collected" max="5" value="0"></progress>
    </div>
    <canvas width="160" height="112" tabindex="0" aria-label="Rune gate. Move the ranger with arrow keys." aria-describedby="goal"></canvas>
    <div class="controls">
      <div class="directions" role="group" aria-label="Move the ranger">${Object.keys(moves).map(direction).join("")}</div>
      <button class="collect" type="button">Add a block</button>
      <button class="replay" type="button" hidden>Replay</button>
    </div>`;
  const get = (selector) => game.querySelector(selector);
  const field = get("canvas");
  const ctx = field.getContext("2d");
  const replay = get(".replay");
  const status = get(".count");
  const goal = get("#goal");
  const directions = get(".directions");
  const add = get(".collect");
  function render() {
    const n = state.found.size;
    const won = n === blocks.length;
    draw(ctx);
    field.tabIndex = won ? -1 : 0;
    field.setAttribute(
      "aria-label",
      won
        ? "Restored portfolio in the rune gate"
        : "Rune gate. Move the ranger with arrow keys.",
    );
    const message = won ? "Page complete! 5 of 5 blocks" : n + " of 5 blocks";
    if (status.textContent !== message) status.textContent = message;
    get("progress").value = n;
    goal.hidden = directions.hidden = add.hidden = won;
    replay.hidden = !won;
    game.classList.toggle("complete", won);
  }
  function collect(i) {
    state.found.add(i);
    render();
    if (!replay.hidden) replay.focus({ preventScroll: true });
  }
  function move([dx, dy]) {
    state.x = Math.max(0, Math.min(6, state.x + dx));
    state.y = Math.max(0, Math.min(3, state.y + dy));
    const hit = blocks.findIndex(([x, y]) => x === state.x && y === state.y);
    if (hit >= 0 && !state.found.has(hit)) collect(hit);
    else draw(ctx);
  }
  game.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") directions.classList.add("dismiss");
      if (!replay.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      const delta = moves[e.key.match(/^Arrow(Up|Down|Left|Right)$/)?.[1]];
      if (delta) {
        e.preventDefault();
        move(delta);
      }
    },
    { signal },
  );
  for (const event of ["pointerover", "focusin"]) {
    directions.addEventListener(
      event,
      () => directions.classList.remove("dismiss"),
      { signal },
    );
  }
  directions.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("button");
      if (button && replay.hidden) move(moves[button.dataset.move]);
    },
    { signal },
  );
  add.addEventListener(
    "click",
    () => {
      if (replay.hidden)
        collect(blocks.findIndex((_, i) => !state.found.has(i)));
    },
    { signal },
  );
  replay.addEventListener(
    "click",
    () => {
      state = start();
      render();
      field.focus({ preventScroll: true });
    },
    { signal },
  );
  render();
  host.append(game);
  signal.addEventListener("abort", () => game.remove(), { once: true });
}
