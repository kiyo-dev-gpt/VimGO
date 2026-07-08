const puzzles = [
  {
    title: "初手は急所",
    size: 9,
    goal: "黒番。白石2子を取る一手を探そう。",
    hint: "白の呼吸点は1つだけ。カーソルを白石の右側へ。",
    start: [
      ["B", 3, 2],
      ["B", 4, 1],
      ["B", 5, 2],
      ["W", 4, 2],
      ["W", 4, 3],
      ["B", 3, 3],
      ["B", 5, 3],
    ],
    cursor: [2, 2],
    answer: [4, 4],
    success: "いい着手！ 白2子を取れたね。"
  },
  {
    title: "隅の一呼吸",
    size: 9,
    goal: "黒番。隅の白石を逃さず取ろう。",
    hint: "左上の形。ggで近くへ行ってからjやlで調整できるよ。",
    start: [
      ["W", 0, 0],
      ["W", 1, 0],
      ["B", 2, 0],
      ["B", 0, 1],
      ["B", 1, 2],
    ],
    cursor: [4, 4],
    answer: [1, 1],
    success: "ばっちり。隅の最後の呼吸点を押さえたよ。"
  },
  {
    title: "4路盤で一歩",
    size: 4,
    goal: "黒番。小さな盤で、白石を取る一点を探そう。",
    hint: "4路盤は端が近い。0や$も試しやすいよ。",
    start: [
      ["B", 0, 1],
      ["B", 1, 0],
      ["W", 1, 1],
      ["B", 2, 1],
    ],
    cursor: [3, 3],
    answer: [1, 2],
    success: "成功！ 小さい盤でも読みはしっかり囲碁だね。"
  }
];

const state = {
  size: 9,
  board: [],
  cursor: { x: 0, y: 0 },
  last: null,
  puzzleIndex: 0,
  history: [],
  historyIndex: -1,
  solved: new Set(),
  moveCount: 0,
  hjklCount: 0,
  achievements: new Set(),
  relativeLabels: true
};

const $ = (id) => document.getElementById(id);
const boardEl = $("board");
const commandInput = $("commandInput");

function emptyBoard(size) {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => null));
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem("vimgo-state") || "{}");
    state.history = saved.history || [];
    state.moveCount = saved.moveCount || 0;
    state.hjklCount = saved.hjklCount || 0;
    state.solved = new Set(saved.solved || []);
    state.achievements = new Set(saved.achievements || []);
    state.relativeLabels = saved.relativeLabels ?? true;
  } catch {
    addLog("保存データは読み込めなかったけれど、このまま遊べるよ。");
  }
}

function saveState() {
  localStorage.setItem("vimgo-state", JSON.stringify({
    history: state.history.slice(0, 12),
    moveCount: state.moveCount,
    hjklCount: state.hjklCount,
    solved: [...state.solved],
    achievements: [...state.achievements],
    relativeLabels: state.relativeLabels
  }));
}

function setupPuzzleSelect() {
  const select = $("puzzleSelect");
  puzzles.forEach((puzzle, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = puzzle.title;
    select.appendChild(option);
  });
  select.addEventListener("change", () => startPuzzle(Number(select.value)));
}

function startPuzzle(index) {
  const puzzle = puzzles[index];
  state.puzzleIndex = index;
  state.size = puzzle.size;
  state.board = emptyBoard(puzzle.size);
  puzzle.start.forEach(([color, y, x]) => {
    state.board[y][x] = color === "B" ? "black" : "white";
  });
  state.cursor = { y: puzzle.cursor[0], x: puzzle.cursor[1] };
  state.last = null;
  $("puzzleSelect").value = String(index);
  $("puzzleTitle").textContent = puzzle.title;
  $("puzzleGoal").textContent = puzzle.goal;
  setTeacher("石を置きたい交点までカーソルを動かして、Enterで着手だよ。");
  updateSizeButtons();
  render();
}

function switchSize(size) {
  state.size = size;
  state.board = emptyBoard(size);
  state.cursor = { x: Math.floor(size / 2), y: Math.floor(size / 2) };
  state.last = null;
  $("puzzleTitle").textContent = `${size}路盤フリー練習`;
  $("puzzleGoal").textContent = "自由に移動と着手を試せる練習盤。詰碁に戻る時は問題を選んでね。";
  setTeacher("hjkl、数字付き移動、0、$、gg、G、w、bを試してみよう。");
  updateSizeButtons();
  render();
}

function updateSizeButtons() {
  document.querySelectorAll(".size-button").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.size) === state.size);
  });
}

function render() {
  boardEl.innerHTML = "";
  boardEl.style.setProperty("--hit", `calc(100% / ${Math.max(state.size - 1, 1)} * 0.82)`);
  const pad = state.size === 4 ? 14 : 7;
  const span = 100 - pad * 2;
  const pos = (i) => `${pad + (span * i) / (state.size - 1)}%`;

  for (let i = 0; i < state.size; i += 1) {
    const h = document.createElement("span");
    h.className = "grid-line h";
    h.style.left = `${pad}%`;
    h.style.right = `${pad}%`;
    h.style.top = pos(i);
    boardEl.appendChild(h);

    const v = document.createElement("span");
    v.className = "grid-line v";
    v.style.top = `${pad}%`;
    v.style.bottom = `${pad}%`;
    v.style.left = pos(i);
    boardEl.appendChild(v);
  }

  getStarPoints(state.size).forEach(([y, x]) => {
    const star = document.createElement("span");
    star.className = "star";
    star.style.left = pos(x);
    star.style.top = pos(y);
    boardEl.appendChild(star);
  });

  for (let y = 0; y < state.size; y += 1) {
    for (let x = 0; x < state.size; x += 1) {
      const point = document.createElement("button");
      point.className = "point";
      point.type = "button";
      point.style.left = pos(x);
      point.style.top = pos(y);
      point.dataset.x = String(x);
      point.dataset.y = String(y);
      point.setAttribute("aria-label", `${y + 1}行 ${x + 1}列`);
      if (state.board[y][x]) point.classList.add(state.board[y][x]);
      if (state.cursor.x === x && state.cursor.y === y) point.classList.add("cursor");
      if (state.last && state.last.x === x && state.last.y === y) point.classList.add("last");
      if (state.relativeLabels && !state.board[y][x]) {
        const label = document.createElement("span");
        label.className = "relative-label";
        label.textContent = relativeCommandFor(y, x);
        point.appendChild(label);
      }
      point.addEventListener("click", () => {
        state.cursor = { x, y };
        setTeacher("ここに置くなら、置くボタンかEnter。確認してから置けるのがVimGo流だよ。");
        render();
      });
      boardEl.appendChild(point);
    }
  }
  updateStats();
  updateRelativeButton();
}

function relativeCommandFor(y, x) {
  const dy = y - state.cursor.y;
  const dx = x - state.cursor.x;
  if (dy === 0 && dx === 0) return "置く";
  const vertical = dy > 0 ? commandPart(dy, "j") : commandPart(-dy, "k");
  const horizontal = dx > 0 ? commandPart(dx, "l") : commandPart(-dx, "h");
  return `${vertical}${horizontal}`;
}

function commandPart(amount, key) {
  if (amount <= 0) return "";
  return `${amount === 1 ? "" : amount}${key}`;
}

function getStarPoints(size) {
  if (size === 19) return [[3, 3], [3, 9], [3, 15], [9, 3], [9, 9], [9, 15], [15, 3], [15, 9], [15, 15]];
  if (size === 13) return [[3, 3], [3, 9], [6, 6], [9, 3], [9, 9]];
  if (size === 9) return [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]];
  return [];
}

function clampCursor() {
  state.cursor.x = Math.max(0, Math.min(state.size - 1, state.cursor.x));
  state.cursor.y = Math.max(0, Math.min(state.size - 1, state.cursor.y));
}

function runCommand(raw) {
  const command = raw.trim();
  if (!command) return;
  if (command !== "Enter") pushHistory(command);

  let consumed = false;
  if (command === "Enter" || command === "place") {
    placeStone();
    consumed = true;
  } else if (command === "gg") {
    state.cursor = { x: 0, y: 0 };
    consumed = true;
  } else if (command === "G") {
    state.cursor = { x: 0, y: state.size - 1 };
    consumed = true;
  } else if (command === "0") {
    state.cursor.x = 0;
    consumed = true;
  } else if (command === "$") {
    state.cursor.x = state.size - 1;
    consumed = true;
  } else if (command === "`") {
    jumpToFirstStoneInRow();
    consumed = true;
  } else if (command === "w" || command === "b") {
    jumpStone(command === "w" ? 1 : -1);
    consumed = true;
  } else {
    consumed = runMovement(command);
  }

  if (consumed) {
    state.moveCount += 1;
    checkAchievements(command);
    saveState();
    render();
  } else {
    setTeacher("まだ知らないコマンドみたい。h/j/k/l、数字付き移動、gg、G、0、$、w、bが使えるよ。");
  }
}

function runMovement(command) {
  const matches = [...command.matchAll(/(\d*)([hjkl])/g)];
  const rebuilt = matches.map((m) => m[0]).join("");
  if (!matches.length || rebuilt !== command) return false;
  matches.forEach((match) => {
    const amount = Number(match[1] || "1");
    const key = match[2];
    if (key === "h") state.cursor.x -= amount;
    if (key === "j") state.cursor.y += amount;
    if (key === "k") state.cursor.y -= amount;
    if (key === "l") state.cursor.x += amount;
    state.hjklCount += amount;
  });
  clampCursor();
  return true;
}

function jumpToFirstStoneInRow() {
  const row = state.board[state.cursor.y];
  const index = row.findIndex(Boolean);
  if (index >= 0) state.cursor.x = index;
  else setTeacher("この行にはまだ石がないよ。");
}

function jumpStone(direction) {
  const stones = [];
  for (let y = 0; y < state.size; y += 1) {
    for (let x = 0; x < state.size; x += 1) {
      if (state.board[y][x]) stones.push({ x, y });
    }
  }
  if (!stones.length) {
    setTeacher("盤上に石が出たら、w/bで石から石へジャンプできるよ。");
    return;
  }
  const currentIndex = stones.findIndex((p) => p.x === state.cursor.x && p.y === state.cursor.y);
  const next = currentIndex < 0
    ? stones[0]
    : stones[(currentIndex + direction + stones.length) % stones.length];
  state.cursor = { ...next };
}

function placeStone() {
  const { x, y } = state.cursor;
  if (state.board[y][x]) {
    setTeacher("そこにはもう石があるよ。カーソルを動かしてから置こう。");
    return;
  }
  state.board[y][x] = "black";
  state.last = { x, y };
  const captured = removeCaptured("white");
  const puzzle = puzzles[state.puzzleIndex];
  if (puzzle && puzzle.size === state.size && puzzle.answer[0] === y && puzzle.answer[1] === x) {
    state.solved.add(String(state.puzzleIndex));
    addLog(`${puzzle.title}を解いた`);
    setTeacher(`${puzzle.success} ${captured}子取れたよ。`);
  } else if (captured > 0) {
    setTeacher(`${captured}子取れたよ。読みがつながってきたね。`);
  } else {
    setTeacher("置けたよ。詰碁では、相手の呼吸点がなくなる場所を探してみよう。");
  }
}

function removeCaptured(color) {
  const visited = new Set();
  let captured = 0;
  for (let y = 0; y < state.size; y += 1) {
    for (let x = 0; x < state.size; x += 1) {
      if (state.board[y][x] !== color || visited.has(`${y},${x}`)) continue;
      const group = collectGroup(y, x, color, visited);
      if (group.liberties === 0) {
        group.stones.forEach((stone) => {
          state.board[stone.y][stone.x] = null;
          captured += 1;
        });
      }
    }
  }
  return captured;
}

function collectGroup(startY, startX, color, visited) {
  const stack = [{ y: startY, x: startX }];
  const stones = [];
  const liberties = new Set();
  visited.add(`${startY},${startX}`);
  while (stack.length) {
    const stone = stack.pop();
    stones.push(stone);
    neighbors(stone.y, stone.x).forEach((next) => {
      const value = state.board[next.y][next.x];
      if (!value) liberties.add(`${next.y},${next.x}`);
      if (value === color && !visited.has(`${next.y},${next.x}`)) {
        visited.add(`${next.y},${next.x}`);
        stack.push(next);
      }
    });
  }
  return { stones, liberties: liberties.size };
}

function neighbors(y, x) {
  return [
    { y: y - 1, x },
    { y: y + 1, x },
    { y, x: x - 1 },
    { y, x: x + 1 }
  ].filter((p) => p.y >= 0 && p.x >= 0 && p.y < state.size && p.x < state.size);
}

function pushHistory(command) {
  state.history = [command, ...state.history.filter((item) => item !== command)].slice(0, 12);
  state.historyIndex = -1;
  renderHistory();
}

function renderHistory() {
  const container = $("historyChips");
  container.innerHTML = "";
  state.history.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = command;
    button.addEventListener("click", () => {
      commandInput.value = command;
      runCommand(command);
      commandInput.value = "";
      commandInput.focus();
    });
    container.appendChild(button);
  });
}

function addLog(text) {
  const key = `log:${text}`;
  if (state.achievements.has(key)) return;
  state.achievements.add(key);
  const li = document.createElement("li");
  li.textContent = text;
  $("growthLog").prepend(li);
  saveState();
}

function hydrateLog() {
  $("growthLog").innerHTML = "";
  [...state.achievements]
    .filter((item) => item.startsWith("log:"))
    .map((item) => item.slice(4))
    .reverse()
    .forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      $("growthLog").prepend(li);
    });
}

function checkAchievements(command) {
  if (/^\d+[hjkl]$/.test(command)) addLog(`初めて${command}を使えた`);
  if (state.hjklCount >= 100) addLog("hjklを100回使った");
  if (state.solved.size >= 3) addLog("詰碁を3問解いた");
}

function setTeacher(message) {
  $("teacherMessage").textContent = message;
}

function updateStats() {
  $("solvedCount").textContent = String(state.solved.size);
  $("moveCount").textContent = String(state.moveCount);
  $("hjklCount").textContent = String(state.hjklCount);
}

function updateRelativeButton() {
  const button = $("relativeButton");
  button.classList.toggle("active", state.relativeLabels);
  button.textContent = state.relativeLabels ? "相対ON" : "相対OFF";
  button.setAttribute("aria-pressed", String(state.relativeLabels));
}

function bindEvents() {
  $("runButton").addEventListener("click", () => {
    runCommand(commandInput.value);
    commandInput.value = "";
    commandInput.focus();
  });

  commandInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runCommand(commandInput.value || "Enter");
      commandInput.value = "";
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      state.historyIndex = Math.min(state.history.length - 1, state.historyIndex + 1);
      commandInput.value = state.history[state.historyIndex] || "";
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      state.historyIndex = Math.max(-1, state.historyIndex - 1);
      commandInput.value = state.historyIndex >= 0 ? state.history[state.historyIndex] : "";
    }
  });

  document.addEventListener("keydown", (event) => {
    if (document.activeElement === commandInput) return;
    if ("hjkl".includes(event.key)) {
      event.preventDefault();
      runCommand(event.key);
    } else if (event.key === "Enter") {
      event.preventDefault();
      runCommand("Enter");
    } else if (event.key === "g") {
      state.pendingG = state.pendingG ? false : true;
      if (!state.pendingG) runCommand("gg");
      setTimeout(() => { state.pendingG = false; }, 500);
    } else if (["0", "$", "w", "b", "G"].includes(event.key)) {
      event.preventDefault();
      runCommand(event.key);
    }
  });

  document.querySelectorAll(".quick-controls button").forEach((button) => {
    button.addEventListener("click", () => runCommand(button.dataset.cmd));
  });

  document.querySelectorAll(".size-button").forEach((button) => {
    button.addEventListener("click", () => switchSize(Number(button.dataset.size)));
  });

  $("hintButton").addEventListener("click", () => setTeacher(puzzles[state.puzzleIndex].hint));
  $("resetButton").addEventListener("click", () => startPuzzle(state.puzzleIndex));
  $("relativeButton").addEventListener("click", () => {
    state.relativeLabels = !state.relativeLabels;
    setTeacher(state.relativeLabels
      ? "相対表示を出したよ。行きたい交点の表示をそのまま打てば移動できるよ。"
      : "相対表示を隠したよ。盤面をすっきり見たい時に使ってね。");
    saveState();
    render();
  });
  $("passButton").addEventListener("click", () => setTeacher("パスも大事な選択。今は練習なので、気軽に読み直そう。"));
  $("clearLogButton").addEventListener("click", () => {
    state.achievements.clear();
    hydrateLog();
    saveState();
  });
}

loadState();
setupPuzzleSelect();
bindEvents();
hydrateLog();
renderHistory();
startPuzzle(0);
