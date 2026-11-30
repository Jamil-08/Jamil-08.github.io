const difficulties = {
  beginner: { rows: 9, columns: 9, mines: 10 },
  intermediate: { rows: 16, columns: 16, mines: 40 },
  expert: { rows: 16, columns: 30, mines: 99 },
};

const difficultySelect = document.querySelector("#difficulty");
const flagModeButton = document.querySelector("#flag-mode");
const mineCounter = document.querySelector("#mine-counter");
const timerDisplay = document.querySelector("#timer");
const faceButton = document.querySelector("#new-game");
const statusMessage = document.querySelector("#status");
const modeStatus = document.querySelector("#mode-status");
const boardViewport = document.querySelector("#board-viewport");
const minefield = document.querySelector("#minefield");

let board = [];
let rows = 0;
let columns = 0;
let mineTotal = 0;
let flagsPlaced = 0;
let safeCellsRevealed = 0;
let elapsedSeconds = 0;
let gameState = "ready";
let flagMode = false;
let timerInterval;

function neighborsOf(index) {
  const row = Math.floor(index / columns);
  const column = index % columns;
  const neighbors = [];

  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
      if (rowOffset === 0 && columnOffset === 0) continue;

      const neighborRow = row + rowOffset;
      const neighborColumn = column + columnOffset;
      if (neighborRow < 0 || neighborRow >= rows || neighborColumn < 0 || neighborColumn >= columns) continue;
      neighbors.push(neighborRow * columns + neighborColumn);
    }
  }

  return neighbors;
}

function updateCounter() {
  const remaining = Math.max(-99, Math.min(999, mineTotal - flagsPlaced));
  mineCounter.textContent = String(remaining).padStart(3, "0");
}

function setCellSize() {
  const availableWidth = Math.max(0, boardViewport.clientWidth - 8);
  const cellSize = Math.max(18, Math.min(32, Math.floor(availableWidth / columns)));
  minefield.style.setProperty("--cell-size", `${cellSize}px`);
}

function updateCell(index) {
  const cell = board[index];
  const button = cell.element;
  button.className = "mine-cell";
  button.textContent = "";
  button.setAttribute("aria-label", `Row ${cell.row + 1}, column ${cell.column + 1}, unrevealed`);

  if (cell.wrongFlag) {
    button.classList.add("is-revealed", "is-wrong-flag");
    button.textContent = "×";
    button.setAttribute("aria-label", `Row ${cell.row + 1}, column ${cell.column + 1}, incorrect flag`);
    return;
  }

  if (cell.flagged) {
    button.classList.add("is-flagged");
    button.textContent = "⚑";
    button.setAttribute("aria-label", `Row ${cell.row + 1}, column ${cell.column + 1}, flagged`);
    return;
  }

  if (!cell.revealed) return;

  button.classList.add("is-revealed");
  button.setAttribute("aria-label", cell.mine
    ? `Row ${cell.row + 1}, column ${cell.column + 1}, mine`
    : `Row ${cell.row + 1}, column ${cell.column + 1}, ${cell.adjacent} adjacent mines`);

  if (cell.mine) {
    button.classList.add("is-mine");
    button.textContent = "✹";
    if (cell.exploded) button.classList.add("is-exploded");
  } else if (cell.adjacent > 0) {
    button.classList.add(`number-${cell.adjacent}`);
    button.textContent = String(cell.adjacent);
  }
}

function updateFace(face, label) {
  faceButton.textContent = face;
  faceButton.setAttribute("aria-label", label);
}

function stopTimer() {
  window.clearInterval(timerInterval);
  timerInterval = undefined;
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = window.setInterval(() => {
    elapsedSeconds = Math.min(999, elapsedSeconds + 1);
    timerDisplay.textContent = String(elapsedSeconds).padStart(3, "0");
    if (elapsedSeconds === 999) stopTimer();
  }, 1000);
}

function placeMines(safeIndex) {
  const safeNeighbors = new Set([safeIndex, ...neighborsOf(safeIndex)]);
  const candidates = board.map((_, index) => index).filter((index) => !safeNeighbors.has(index));

  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
  }

  candidates.slice(0, mineTotal).forEach((index) => {
    board[index].mine = true;
  });

  board.forEach((cell, index) => {
    if (!cell.mine) return;
    neighborsOf(index).forEach((neighborIndex) => {
      board[neighborIndex].adjacent += 1;
    });
  });
}

function createBoard() {
  stopTimer();
  const settings = difficulties[difficultySelect.value];
  rows = settings.rows;
  columns = settings.columns;
  mineTotal = settings.mines;
  flagsPlaced = 0;
  safeCellsRevealed = 0;
  elapsedSeconds = 0;
  gameState = "ready";
  flagMode = false;
  flagModeButton.setAttribute("aria-pressed", "false");
  flagModeButton.textContent = "⚑ Flag mode: off";
  timerDisplay.textContent = "000";
  updateCounter();
  updateFace("🙂", "Start a new game");
  statusMessage.textContent = "First click is safe. Find all the mines!";
  modeStatus.textContent = "Click to reveal · right-click to flag";
  minefield.replaceChildren();
  minefield.style.setProperty("--columns", columns);
  minefield.setAttribute("aria-rowcount", String(rows));
  minefield.setAttribute("aria-colcount", String(columns));

  board = Array.from({ length: rows * columns }, (_, index) => ({
    row: Math.floor(index / columns),
    column: index % columns,
    mine: false,
    adjacent: 0,
    revealed: false,
    flagged: false,
    wrongFlag: false,
    exploded: false,
    element: null,
  }));

  const fragment = document.createDocumentFragment();
  board.forEach((cell, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mine-cell";
    button.dataset.cell = String(index);
    button.setAttribute("role", "gridcell");
    button.tabIndex = index === 0 ? 0 : -1;
    cell.element = button;
    fragment.append(button);
  });
  minefield.append(fragment);
  board.forEach((_, index) => updateCell(index));
  setCellSize();
}

function endGame(won, explodedIndex = -1) {
  gameState = won ? "won" : "lost";
  stopTimer();

  if (won) {
    board.forEach((cell) => {
      if (cell.mine) cell.flagged = true;
    });
    flagsPlaced = mineTotal;
    updateFace("😎", "You won! Start a new game");
    statusMessage.textContent = "You cleared the field. Nice work!";
  } else {
    board.forEach((cell, index) => {
      if (cell.flagged && !cell.mine) cell.wrongFlag = true;
      if (cell.mine) {
        cell.revealed = true;
        cell.exploded = index === explodedIndex;
      }
    });
    updateFace("☹️", "Game over. Start a new game");
    statusMessage.textContent = "Boom! Try another board.";
  }

  updateCounter();
  board.forEach((_, index) => updateCell(index));
}

function revealArea(startIndex) {
  const pending = [startIndex];

  while (pending.length > 0) {
    const index = pending.pop();
    const cell = board[index];
    if (cell.revealed || cell.flagged || cell.mine) continue;

    cell.revealed = true;
    safeCellsRevealed += 1;
    updateCell(index);

    if (cell.adjacent === 0) {
      neighborsOf(index).forEach((neighborIndex) => {
        if (!board[neighborIndex].revealed && !board[neighborIndex].flagged) pending.push(neighborIndex);
      });
    }
  }

  if (safeCellsRevealed === board.length - mineTotal) {
    endGame(true);
  }
}

function revealCell(index) {
  if (gameState === "won" || gameState === "lost") return;
  const cell = board[index];
  if (cell.flagged) return;

  if (cell.revealed) {
    const neighbors = neighborsOf(index);
    const adjacentFlags = neighbors.filter((neighborIndex) => board[neighborIndex].flagged).length;
    if (cell.adjacent > 0 && adjacentFlags === cell.adjacent) {
      neighbors.filter((neighborIndex) => !board[neighborIndex].flagged && !board[neighborIndex].revealed)
        .forEach((neighborIndex) => {
          if (gameState === "playing" && board[neighborIndex].mine) {
            endGame(false, neighborIndex);
          } else if (gameState === "playing") {
            revealArea(neighborIndex);
          }
        });
    }
    return;
  }

  if (gameState === "ready") {
    placeMines(index);
    gameState = "playing";
    startTimer();
  }

  if (cell.mine) {
    endGame(false, index);
    return;
  }

  revealArea(index);
  if (gameState === "playing") {
    statusMessage.textContent = "Keep going — the numbers show nearby mines.";
  }
}

function toggleFlag(index) {
  if (gameState === "won" || gameState === "lost" || board[index].revealed) return;
  const cell = board[index];
  cell.flagged = !cell.flagged;
  flagsPlaced += cell.flagged ? 1 : -1;
  updateCounter();
  updateCell(index);
}

function setFlagMode(enabled) {
  flagMode = enabled;
  flagModeButton.setAttribute("aria-pressed", String(flagMode));
  flagModeButton.textContent = flagMode ? "⚑ Flag mode: on" : "⚑ Flag mode: off";
  modeStatus.textContent = flagMode ? "Flag mode · click a square to mark it" : "Click to reveal · right-click to flag";
}

minefield.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-cell]");
  if (!button) return;
  const index = Number(button.dataset.cell);
  if (flagMode) {
    toggleFlag(index);
  } else {
    revealCell(index);
  }
});

minefield.addEventListener("contextmenu", (event) => {
  const button = event.target.closest("button[data-cell]");
  if (!button) return;
  event.preventDefault();
  toggleFlag(Number(button.dataset.cell));
});

minefield.addEventListener("keydown", (event) => {
  const currentButton = event.target.closest("button[data-cell]");
  if (!currentButton) return;
  const currentIndex = Number(currentButton.dataset.cell);
  let nextIndex = currentIndex;

  if (event.key === "ArrowUp") nextIndex -= columns;
  else if (event.key === "ArrowDown") nextIndex += columns;
  else if (event.key === "ArrowLeft") nextIndex -= 1;
  else if (event.key === "ArrowRight") nextIndex += 1;
  else if (event.key.toLowerCase() === "f") {
    event.preventDefault();
    toggleFlag(currentIndex);
    return;
  } else {
    return;
  }

  event.preventDefault();
  if (nextIndex < 0 || nextIndex >= board.length) return;
  if (event.key === "ArrowLeft" && currentIndex % columns === 0) return;
  if (event.key === "ArrowRight" && currentIndex % columns === columns - 1) return;
  currentButton.tabIndex = -1;
  board[nextIndex].element.tabIndex = 0;
  board[nextIndex].element.focus();
});

flagModeButton.addEventListener("click", () => {
  setFlagMode(!flagMode);
});

faceButton.addEventListener("click", createBoard);
difficultySelect.addEventListener("change", createBoard);
window.addEventListener("resize", setCellSize);
createBoard();
