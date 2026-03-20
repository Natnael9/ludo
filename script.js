const Route = [
  [
    [0, 1, 2, 3],
    27,
    28,
    29,
    30,
    31,
    19,
    16,
    13,
    10,
    7,
    4,
    5,
    6,
    9,
    12,
    15,
    18,
    21,
    44,
    45,
    46,
    47,
    48,
    49,
    55,
    61,
    60,
    59,
    58,
    57,
    56,
    68,
    71,
    74,
    77,
    80,
    83,
    82,
    81,
    78,
    75,
    72,
    69,
    66,
    43,
    42,
    41,
    40,
    39,
    38,
    32,
    33,
    34,
    35,
    36,
    37,
    100,
  ],
  [
    [22, 23, 24, 25],
    9,
    12,
    15,
    18,
    21,
    44,
    45,
    46,
    47,
    48,
    49,
    55,
    61,
    60,
    59,
    58,
    57,
    56,
    68,
    71,
    74,
    77,
    80,
    83,
    82,
    81,
    78,
    75,
    72,
    69,
    66,
    43,
    42,
    41,
    40,
    39,
    38,
    32,
    26,
    27,
    28,
    29,
    30,
    31,
    19,
    16,
    13,
    10,
    7,
    4,
    5,
    8,
    11,
    14,
    17,
    20,
    100,
  ],
  [
    [62, 63, 64, 65],
    78,
    75,
    72,
    69,
    66,
    43,
    42,
    41,
    40,
    39,
    38,
    32,
    26,
    27,
    28,
    29,
    30,
    31,
    19,
    16,
    13,
    10,
    7,
    4,
    5,
    6,
    9,
    12,
    15,
    18,
    21,
    44,
    45,
    46,
    47,
    48,
    49,
    55,
    61,
    60,
    59,
    58,
    57,
    56,
    68,
    71,
    74,
    77,
    80,
    83,
    82,
    79,
    76,
    73,
    70,
    67,
    100,
  ],
  [
    [84, 85, 86, 87],
    60,
    59,
    58,
    57,
    56,
    68,
    71,
    74,
    77,
    80,
    83,
    82,
    81,
    78,
    75,
    72,
    69,
    66,
    43,
    42,
    41,
    40,
    39,
    38,
    32,
    26,
    27,
    28,
    29,
    30,
    31,
    19,
    16,
    13,
    10,
    7,
    4,
    5,
    6,
    9,
    12,
    15,
    18,
    21,
    44,
    45,
    46,
    47,
    48,
    49,
    55,
    54,
    53,
    52,
    51,
    50,
    100,
  ],
];

const fin = document.getElementsByClassName("fbtn");
const box = document.getElementsByClassName("button");
const obox = document.getElementsByClassName("tooltip");
const diceValueNode = document.getElementById("dice_value");
const cover = document.getElementById("cover");
const cover1 = document.getElementById("cover1");
const currentWinner = document.getElementById("current");
const connectionStatus = document.getElementById("connection_status");
const gameRoom = document.getElementById("game_room");
const gameStatus = document.getElementById("game_status");
const lobbyMessage = document.getElementById("lobby_message");
const roomLabel = document.getElementById("room_label");
const playerStrip = document.getElementById("player_strip");
const playerNameInput = document.getElementById("player_name");
const roomCodeInput = document.getElementById("room_code_input");
const createRoomButton = document.getElementById("create_room_btn");
const joinRoomButton = document.getElementById("join_room_btn");
const startGameButton = document.getElementById("start_game_btn");
const quitRoomButton = document.getElementById("quit_room_btn");
const stopRoomButton = document.getElementById("stop_room_btn");

const colorBoxes = [
  [33, 34, 35, 36, 37, 27],
  [8, 11, 14, 17, 20, 9],
  [79, 76, 73, 70, 67, 78],
  [54, 53, 52, 51, 50, 60],
];
const colorNames = ["Red", "Green", "Blue", "Yellow"];
const diceColors = ["#fd3333", "#7ce22b", "#276af9", "#ffed05"];
const diceFont = ["one", "two", "three", "four", "five", "six"];
const dotClasses = ["redDot", "greenDot", "blueDot", "yellowDot"];
const safeCells = new Set([10, 47, 40, 77, 27, 78, 9, 60]);

const clientState = {
  me: null,
  players: [],
  roomCode: "",
  gameHostId: null,
  started: false,
  canStart: false,
  canRoll: false,
  minPlayers: 2,
  maxPlayers: 4,
  yourValidMoves: [],
  game: null,
  socket: null,
};

function resetRoomState(message) {
  clientState.me = null;
  clientState.players = [];
  clientState.roomCode = "";
  clientState.gameHostId = null;
  clientState.started = false;
  clientState.canStart = false;
  clientState.canRoll = false;
  clientState.yourValidMoves = [];
  clientState.game = null;
  roomLabel.textContent = "";
  if (message) {
    lobbyMessage.textContent = message;
    gameStatus.textContent = message;
  }
}

function paintBoardPaths() {
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 6; j += 1) {
      if (i === 0) {
        box[colorBoxes[i][j]].style.backgroundColor = "#fd3333";
      } else if (i === 1) {
        box[colorBoxes[i][j]].style.backgroundColor = "#7ce22b";
      } else if (i === 2) {
        box[colorBoxes[i][j]].style.backgroundColor = "#276af9";
      } else {
        box[colorBoxes[i][j]].style.backgroundColor = "#ffed05";
      }
    }
  }
}

function starred() {
  box[10].classList.add("star");
  box[47].classList.add("star");
  box[40].classList.add("star");
  box[77].classList.add("star");
}

function resetBoardBoxes() {
  for (let index = 0; index < 88; index += 1) {
    box[index].innerHTML = "";
    box[index].style.boxShadow = "none";
    box[index].style.transform = "none";
    obox[index].style.backgroundColor = "transparent";
    box[index].classList.remove("tooltiptext");
  }
}

function resetFinishedTokens() {
  for (let index = 0; index < fin.length; index += 1) {
    fin[index].innerHTML = "";
  }
}

function tokenButtonHtml(colorIndex, tokenIndex, clickable) {
  const disabledAttribute = clickable ? "" : "disabled";

  return (
    `<button class="dot ${dotClasses[colorIndex]}" ` +
    `onclick="play(${colorIndex}, ${tokenIndex})" ${disabledAttribute}></button>`
  );
}

function drawFinishedTokens(finishs) {
  for (let colorIndex = 0; colorIndex < 4; colorIndex += 1) {
    for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
      if (finishs[colorIndex][tokenIndex] !== 1) {
        continue;
      }

      const finishedIndex = colorIndex * 4 + tokenIndex;
      fin[finishedIndex].innerHTML = `<button class="dot ${dotClasses[colorIndex]}"></button>`;
    }
  }
}

function renderTokens(game) {
  const occupancy = new Map();

  for (let colorIndex = 0; colorIndex < 4; colorIndex += 1) {
    for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
      const position = game.positions[colorIndex][tokenIndex];

      if (position >= 88) {
        continue;
      }

      const clickable =
        clientState.me &&
        clientState.me.colorIndex === colorIndex &&
        clientState.yourValidMoves.includes(tokenIndex) &&
        game.pendingRollValue !== null;

      if (!occupancy.has(position)) {
        occupancy.set(position, []);
      }

      occupancy.get(position).push(
        tokenButtonHtml(colorIndex, tokenIndex, clickable)
      );
    }
  }

  occupancy.forEach((tokens, position) => {
    box[position].innerHTML = tokens.join("");

    if (tokens.length > 1) {
      box[position].classList.add("tooltiptext");
      obox[position].style.backgroundColor = "#ff7cfd";
    }
  });
}

function highlightPlayableTokens(game) {
  if (!clientState.me || game.pendingRollValue === null) {
    return;
  }

  const colorIndex = clientState.me.colorIndex;

  clientState.yourValidMoves.forEach((tokenIndex) => {
    const progress = getProgressForToken(colorIndex, tokenIndex, game);
    const position =
      progress === 0 ? Route[colorIndex][0][tokenIndex] : game.positions[colorIndex][tokenIndex];

    if (position < 88) {
      box[position].style.boxShadow = "inset 10px 10px 100px rgba(0, 0, 0, 0.35)";
      box[position].style.transform = "scale(1.12)";
      box[position].style.transition = "all 0.25s";
    }
  });
}

function getProgressForToken(colorIndex, tokenIndex, game) {
  for (let step = 0; step < Route[colorIndex].length; step += 1) {
    if (Route[colorIndex][step] === game.positions[colorIndex][tokenIndex]) {
      return step;
    }
  }

  if (game.finishs[colorIndex][tokenIndex] === 1) {
    return 58;
  }

  return 0;
}

function canLocalPlayerRoll() {
  return Boolean(
    clientState.started &&
      clientState.me &&
      clientState.game &&
      clientState.game.winnerColorIndex === null &&
      clientState.game.pendingRollValue === null &&
      clientState.game.currentTurnColorIndex === clientState.me.colorIndex
  );
}

function renderDice() {
  const allDice = ["red_dice", "green_dice", "blue_dice", "yellow_dice"];
  const currentTurnColorIndex = clientState.game?.currentTurnColorIndex ?? null;
  const localPlayerCanRoll = canLocalPlayerRoll();

  allDice.forEach((id, index) => {
    const button = document.getElementById(id);
    const holder = button.closest(".rollDie");

    button.disabled = true;
    button.style.color = "#6c728a";
    button.style.backgroundColor = "#ffffff";
    button.style.boxShadow = "none";
    button.style.transform = "scale(1)";

    if (holder) {
      holder.style.boxShadow = "none";
      holder.style.backgroundColor = "white";
      holder.style.transition = "all 0.25s";
    }

    if (currentTurnColorIndex === index) {
      button.style.color = diceColors[index];
      button.style.boxShadow = `0 0 0 4px ${diceColors[index]}33, 0 12px 24px ${diceColors[index]}33`;
      button.style.transform = "scale(1.06)";

      if (holder) {
        holder.style.backgroundColor = `${diceColors[index]}14`;
        holder.style.boxShadow = `inset 0 0 0 2px ${diceColors[index]}55`;
      }
    }

    if (
      clientState.me &&
      localPlayerCanRoll &&
      clientState.me.colorIndex === index
    ) {
      button.disabled = false;
      button.style.color = diceColors[index];
    }
  });

  if (!clientState.game) {
    diceValueNode.innerHTML = "";
    return;
  }

  const colorIndex =
    currentTurnColorIndex === null ? clientState.me?.colorIndex || 0 : currentTurnColorIndex;

  if (clientState.game.lastDiceValue === null) {
    diceValueNode.style.color = diceColors[colorIndex];
    diceValueNode.innerHTML = `<i class="fas fa-dice-d6"></i>`;
    return;
  }

  diceValueNode.style.color = diceColors[colorIndex];
  diceValueNode.innerHTML = `<i class="fas fa-dice-${
    diceFont[clientState.game.lastDiceValue - 1]
  }"></i>`;
}

function renderPlayers() {
  playerStrip.innerHTML = "";

  clientState.players.forEach((player) => {
    const playerCard = document.createElement("div");
    const isTurn =
      clientState.started &&
      clientState.game &&
      clientState.game.currentTurnColorIndex === player.colorIndex;
    const isMe = clientState.me && clientState.me.id === player.id;

    playerCard.className = "player_chip";
    if (isTurn) {
      playerCard.classList.add("active");
    }

    playerCard.innerHTML = `
      <span class="player_color" style="background:${diceColors[player.colorIndex]}"></span>
      <span>${player.name}${isMe ? " (You)" : ""}</span>
      <span class="player_state">${player.connected ? "online" : "offline"}</span>
    `;
    playerStrip.appendChild(playerCard);
  });
}

function renderRoomControls() {
  const inRoom = Boolean(clientState.roomCode);
  const isHost =
    Boolean(clientState.me) && clientState.me.id === clientState.gameHostId;

  quitRoomButton.style.display = inRoom ? "inline-flex" : "none";
  stopRoomButton.style.display = inRoom && isHost ? "inline-flex" : "none";
}

function renderLobby() {
  if (clientState.started) {
    cover.style.display = "none";
    startGameButton.style.display = "none";
    return;
  }

  cover.style.display = "flex";

  if (!clientState.roomCode) {
    roomLabel.textContent = "";
    startGameButton.style.display = "none";
    return;
  }

  roomLabel.textContent = `Room Code: ${clientState.roomCode}`;

  if (clientState.canStart) {
    startGameButton.style.display = "inline-flex";
  } else {
    startGameButton.style.display = "none";
  }

  lobbyMessage.textContent =
    clientState.players.length >= clientState.minPlayers
      ? `Ready to start with ${clientState.players.length} player${
          clientState.players.length === 1 ? "" : "s"
        }. Host can start now or wait for more.`
      : `Waiting for players: ${clientState.players.length}/${clientState.minPlayers} minimum joined. Up to ${clientState.maxPlayers} can play.`;
}

function renderGame() {
  resetBoardBoxes();
  resetFinishedTokens();

  if (clientState.game) {
    renderTokens(clientState.game);
    drawFinishedTokens(clientState.game.finishs);
    highlightPlayableTokens(clientState.game);
  }

  renderDice();
  renderPlayers();
  renderRoomControls();
  renderLobby();

  gameRoom.textContent = clientState.roomCode || "Not joined";
  gameStatus.textContent =
    clientState.game?.statusText || "Create or join a room to begin.";

  if (
    clientState.game &&
    clientState.game.winnerColorIndex !== null &&
    currentWinner
  ) {
    currentWinner.textContent = `${colorNames[clientState.game.winnerColorIndex]} wins`;
    cover1.style.display = "block";
  } else {
    cover1.style.display = "none";
  }
}

function setDisconnectedState(message) {
  connectionStatus.textContent = message;
  clientState.canRoll = false;
  clientState.canStart = false;
  clientState.yourValidMoves = [];
  renderGame();
}

function sendMessage(payload) {
  if (!clientState.socket || clientState.socket.readyState !== WebSocket.OPEN) {
    return;
  }

  clientState.socket.send(JSON.stringify(payload));
}

function getPlayerName() {
  return playerNameInput.value.trim() || "Player";
}

function connectSocket() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(`${protocol}//${window.location.host}`);
  clientState.socket = socket;

  socket.addEventListener("open", () => {
    connectionStatus.textContent = "Connected";
  });

  socket.addEventListener("close", () => {
    setDisconnectedState("Disconnected");
  });

  socket.addEventListener("message", (event) => {
    const payload = JSON.parse(event.data);

    if (payload.type === "welcome") {
      connectionStatus.textContent = "Connected";
      return;
    }

    if (payload.type === "error") {
      lobbyMessage.textContent = payload.message;
      gameStatus.textContent = payload.message;
      return;
    }

    if (payload.type === "left_room") {
      resetRoomState(payload.message || "You left the room.");
      renderGame();
      return;
    }

    if (payload.type === "room_closed") {
      resetRoomState(payload.message || "The room was closed.");
      renderGame();
      return;
    }

    if (payload.type === "state") {
      clientState.me = payload.me;
      clientState.players = payload.players || [];
      clientState.roomCode = payload.roomCode || "";
      clientState.gameHostId = payload.hostId || null;
      clientState.started = payload.started;
      clientState.canStart = payload.canStart;
      clientState.canRoll = payload.canRoll;
      clientState.minPlayers = payload.minPlayers || 2;
      clientState.maxPlayers = payload.maxPlayers || 4;
      clientState.yourValidMoves = payload.yourValidMoves || [];
      clientState.game = payload.game;
      renderGame();
    }
  });
}

function createRoom() {
  sendMessage({
    type: "create_room",
    name: getPlayerName(),
  });
}

function joinRoom() {
  sendMessage({
    type: "join_room",
    name: getPlayerName(),
    roomCode: roomCodeInput.value.trim().toUpperCase(),
  });
}

function startMultiplayerGame() {
  sendMessage({
    type: "start_game",
  });
}

function quitRoom() {
  sendMessage({
    type: "quit_room",
  });
}

function stopRoom() {
  sendMessage({
    type: "stop_room",
  });
}

window.Roll = function Roll() {
  if (!canLocalPlayerRoll()) {
    return;
  }

  sendMessage({
    type: "roll_dice",
  });
};

window.play = function play(colorIndex, tokenIndex) {
  if (
    !clientState.me ||
    colorIndex !== clientState.me.colorIndex ||
    !clientState.yourValidMoves.includes(tokenIndex)
  ) {
    return;
  }

  sendMessage({
    type: "move_token",
    tokenIndex,
  });
};

createRoomButton.addEventListener("click", createRoom);
joinRoomButton.addEventListener("click", joinRoom);
startGameButton.addEventListener("click", startMultiplayerGame);
quitRoomButton.addEventListener("click", quitRoom);
stopRoomButton.addEventListener("click", stopRoom);

roomCodeInput.addEventListener("input", () => {
  roomCodeInput.value = roomCodeInput.value.toUpperCase();
});

paintBoardPaths();
starred();
renderGame();
connectSocket();
