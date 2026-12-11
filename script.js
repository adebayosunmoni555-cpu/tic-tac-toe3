const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const resetBtn = document.getElementById("reset-btn");
const resetScoresBtn = document.getElementById("reset-scores-btn");

const mode2pBtn = document.getElementById("mode-2p");
const modeAiBtn = document.getElementById("mode-ai");
const difficultyPanel = document.getElementById("difficulty-panel");
const diffBtns = document.querySelectorAll(".diff-btn");

const labelX = document.getElementById("label-x");
const labelO = document.getElementById("label-o");

const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawsEl = document.getElementById("score-draws");

const WIN_PATTERNS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let board = Array(9).fill("");
let currentPlayer = "X";
let gameActive = true;
let gameMode = "2p"; 
let aiDifficulty = "hard"; 
let aiThinking = false;

let scores = {
  X: 0,
  O: 0,
  draws: 0,
};

function getPlayerLabel(player) {
  if (gameMode === "ai" && player === "O") {
    return "Computer (O)";
  }
  if (gameMode === "ai" && player === "X") {
    return "You (X)";
  }
  return `Player ${player}`;
}

function updateModeLabels() {
  if (gameMode === "ai") {
    labelX.textContent = "You (X)";
    labelO.textContent = "Computer (O)";
    difficultyPanel.classList.remove("hidden");
  } else {
    labelX.textContent = "Player X";
    labelO.textContent = "Player O";
    difficultyPanel.classList.add("hidden");
  }
}

function updateStatus(text) {
  statusText.textContent = text;
}

function updateScoreboard() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawsEl.textContent = scores.draws;
}

function evaluateBoard(state) {
  for (const pattern of WIN_PATTERNS) {
    const [a, b, c] = pattern;
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return { winner: state[a], line: pattern };
    }
  }
  if (!state.includes("")) {
    return { winner: "draw", line: null };
  }
  return null;
}

function highlightWinningCells(line) {
  line.forEach((index) => {
    cells[index].classList.add("win");
  });
}

function syncCellsDisabledState() {
  cells.forEach((cell, idx) => {
    cell.disabled = !gameActive || aiThinking || board[idx] !== "";
  });
}

function applyMove(index, player) {
  board[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add(player.toLowerCase());

  const outcome = evaluateBoard(board);

  if (outcome?.winner === "X" || outcome?.winner === "O") {
    scores[outcome.winner] += 1;
    updateScoreboard();
    highlightWinningCells(outcome.line);
    updateStatus(`${getPlayerLabel(outcome.winner)} wins!`);
    gameActive = false;
    aiThinking = false;
    syncCellsDisabledState();
    return true;
  }

  if (outcome?.winner === "draw") {
    scores.draws += 1;
    updateScoreboard();
    updateStatus("It's a draw!");
    gameActive = false;
    aiThinking = false;
    syncCellsDisabledState();
    return true;
  }

  currentPlayer = currentPlayer === "X" ? "O" : "X";
  updateStatus(`${getPlayerLabel(currentPlayer)}'s turn`);
  syncCellsDisabledState();
  return false;
}

function getEmptyIndices(state) {
  return state
    .map((val, idx) => (val === "" ? idx : -1))
    .filter((idx) => idx !== -1);
}

function getRandomMove(state) {
  const empty = getEmptyIndices(state);
  if (empty.length === 0) return -1;
  return empty[Math.floor(Math.random() * empty.length)];
}

function findImmediateMove(state, player) {
  for (const idx of getEmptyIndices(state)) {
    state[idx] = player;
    const outcome = evaluateBoard(state);
    state[idx] = "";
    if (outcome?.winner === player) {
      return idx;
    }
  }
  return -1;
}

function getMediumAiMove(state) {
  const winMove = findImmediateMove(state, "O");
  if (winMove !== -1) return winMove;

  const blockMove = findImmediateMove(state, "X");
  if (blockMove !== -1) return blockMove;

  return getRandomMove(state);
}

function minimax(state, depth, isMaximizing) {
  const outcome = evaluateBoard(state);
  if (outcome?.winner === "O") return 10 - depth;
  if (outcome?.winner === "X") return depth - 10;
  if (outcome?.winner === "draw") return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (state[i] === "") {
        state[i] = "O";
        const score = minimax(state, depth + 1, false);
        state[i] = "";
        bestScore = Math.max(bestScore, score);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < 9; i++) {
      if (state[i] === "") {
        state[i] = "X";
        const score = minimax(state, depth + 1, true);
        state[i] = "";
        bestScore = Math.min(bestScore, score);
      }
    }
    return bestScore;
  }
}

function getHardAiMove(state) {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (state[i] === "") {
      state[i] = "O";
      const score = minimax(state, 0, false);
      state[i] = "";
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
  }
  return bestMove;
}

function getAiMove(state) {
  if (aiDifficulty === "easy") {
    return getRandomMove(state);
  }
  if (aiDifficulty === "medium") {
    return getMediumAiMove([...state]);
  }
  return getHardAiMove([...state]);
}

function triggerAiMove() {
  if (!gameActive || gameMode !== "ai" || currentPlayer !== "O") return;

  aiThinking = true;
  updateStatus("Computer (O) is thinking...");
  syncCellsDisabledState();

  setTimeout(() => {
    if (!gameActive || gameMode !== "ai" || currentPlayer !== "O") {
      aiThinking = false;
      return;
    }
    const moveIndex = getAiMove([...board]);
    aiThinking = false;
    if (moveIndex !== -1) {
      applyMove(moveIndex, "O");
    }
  }, 220);
}

function handleCellClick(event) {
  const cell = event.currentTarget;
  const index = Number(cell.dataset.index);

  if (!gameActive || aiThinking || board[index] !== "") return;
  if (gameMode === "ai" && currentPlayer === "O") return;

  const roundEnded = applyMove(index, currentPlayer);
  if (!roundEnded && gameMode === "ai" && currentPlayer === "O") {
    triggerAiMove();
  }
}

function resetRound() {
  board = Array(9).fill("");
  currentPlayer = "X";
  gameActive = true;
  aiThinking = false;
  updateStatus(`${getPlayerLabel("X")}'s turn`);

  cells.forEach((cell) => {
    cell.textContent = "";
    cell.classList.remove("x", "o", "win");
    cell.disabled = false;
  });
}

function resetScores() {
  scores = { X: 0, O: 0, draws: 0 };
  updateScoreboard();
  resetRound();
}

function setMode(newMode) {
  if (gameMode === newMode) return;
  gameMode = newMode;

  const isAi = gameMode === "ai";
  mode2pBtn.classList.toggle("active", !isAi);
  mode2pBtn.setAttribute("aria-pressed", String(!isAi));
  modeAiBtn.classList.toggle("active", isAi);
  modeAiBtn.setAttribute("aria-pressed", String(isAi));

  updateModeLabels();
  resetScores();
}

function setDifficulty(newDiff) {
  if (aiDifficulty === newDiff) return;
  aiDifficulty = newDiff;

  diffBtns.forEach((btn) => {
    const isSelected = btn.dataset.diff === aiDifficulty;
    btn.classList.toggle("active", isSelected);
    btn.setAttribute("aria-pressed", String(isSelected));
  });

  resetScores();
}

cells.forEach((cell) => cell.addEventListener("click", handleCellClick));
resetBtn.addEventListener("click", resetRound);
resetScoresBtn.addEventListener("click", resetScores);
mode2pBtn.addEventListener("click", () => setMode("2p"));
modeAiBtn.addEventListener("click", () => setMode("ai"));
diffBtns.forEach((btn) =>
  btn.addEventListener("click", () => setDifficulty(btn.dataset.diff))
);

updateModeLabels();
updateStatus(`${getPlayerLabel("X")}'s turn`);