const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const COLOR_NAMES = ["Red", "Green", "Blue", "Yellow"];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
const INITIAL_POSITIONS = [
  [0, 1, 2, 3],
  [22, 23, 24, 25],
  [62, 63, 64, 65],
  [84, 85, 86, 87],
];
const SAFE_CELLS = new Set([10, 47, 40, 77, 27, 78, 9, 60]);
const ROUTES = [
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
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
};

const rooms = new Map();
const clients = new Map();

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

function createGameState() {
  return {
    positions: cloneGrid(INITIAL_POSITIONS),
    lastValues: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    finishs: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    pendingRollValue: null,
    lastDiceValue: null,
    winnerColorIndex: null,
    statusText: "Waiting for the host to start the game.",
  };
}

function generateRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";

  for (let index = 0; index < 5; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }

  if (rooms.has(code)) {
    return generateRoomCode();
  }

  return code;
}

function colorName(colorIndex) {
  return COLOR_NAMES[colorIndex];
}

function getTurnOrder(room) {
  return room.players
    .filter((player) => player.connected)
    .map((player) => player.colorIndex);
}

function getCurrentTurnColor(room) {
  const turnOrder = getTurnOrder(room);

  if (turnOrder.length === 0) {
    return null;
  }

  return turnOrder[room.turnPointer % turnOrder.length];
}

function createRoomState(hostClient, playerName) {
  const roomCode = generateRoomCode();
  const room = {
    code: roomCode,
    hostId: hostClient.id,
    players: [],
    sockets: new Set(),
    started: false,
    turnPointer: 0,
    sixRollStreak: 0,
    game: createGameState(),
  };

  rooms.set(roomCode, room);
  addPlayerToRoom(room, hostClient, playerName);

  return room;
}

function addPlayerToRoom(room, client, playerName) {
  const colorIndex = room.players.length;
  const player = {
    id: client.id,
    name: playerName || `Player ${colorIndex + 1}`,
    colorIndex,
    connected: true,
  };

  room.players.push(player);
  room.sockets.add(client.socket);
  client.roomCode = room.code;
}

function send(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room) {
  room.sockets.forEach((socket) => {
    const client = clients.get(socket);

    if (!client) {
      return;
    }

    send(socket, buildStatePayload(room, client.id));
  });
}

function buildStatePayload(room, clientId) {
  const me = room.players.find((player) => player.id === clientId) || null;
  const currentTurnColorIndex = room.started ? getCurrentTurnColor(room) : null;
  const canRoll =
    room.started &&
    me &&
    me.connected &&
    room.game.winnerColorIndex === null &&
    currentTurnColorIndex === me.colorIndex &&
    room.game.pendingRollValue === null;
  const yourValidMoves =
    room.started &&
    me &&
    currentTurnColorIndex === me.colorIndex &&
    room.game.pendingRollValue !== null
      ? getMovableTokens(room, me.colorIndex, room.game.pendingRollValue)
      : [];

  return {
    type: "state",
    roomCode: room.code,
    hostId: room.hostId,
    started: room.started,
    canStart:
      clientId === room.hostId &&
      room.started === false &&
      room.players.length >= MIN_PLAYERS,
    me,
    players: room.players,
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    game: {
      currentTurnColorIndex,
      finishs: room.game.finishs,
      lastDiceValue: room.game.lastDiceValue,
      pendingRollValue: room.game.pendingRollValue,
      positions: room.game.positions,
      statusText: room.game.statusText,
      winnerColorIndex: room.game.winnerColorIndex,
    },
    yourValidMoves,
  };
}

function getMovableTokens(room, colorIndex, diceValue) {
  const movable = [];
  const { lastValues } = room.game;

  for (let tokenIndex = 0; tokenIndex < 4; tokenIndex += 1) {
    const progress = lastValues[colorIndex][tokenIndex];

    if (progress === 58) {
      continue;
    }

    if (progress === 0) {
      if (diceValue === 6) {
        movable.push(tokenIndex);
      }

      continue;
    }

    if (progress + diceValue <= 57) {
      movable.push(tokenIndex);
    }
  }

  return movable;
}

function advanceTurn(room) {
  const turnOrder = getTurnOrder(room);

  if (turnOrder.length === 0) {
    room.turnPointer = 0;
    room.game.pendingRollValue = null;
    room.sixRollStreak = 0;
    room.game.statusText = "Waiting for players.";
    return;
  }

  room.turnPointer = (room.turnPointer + 1) % turnOrder.length;
  room.sixRollStreak = 0;
  room.game.pendingRollValue = null;
  room.game.statusText = `${colorName(getCurrentTurnColor(room))}'s turn to roll.`;
}

function startGame(room) {
  room.started = true;
  room.players.forEach((player) => {
    player.connected = true;
  });
  room.turnPointer = 0;
  room.sixRollStreak = 0;
  room.game = createGameState();
  room.game.statusText = `${colorName(getCurrentTurnColor(room))}'s turn to roll.`;
}

function closeRoom(room, message) {
  room.sockets.forEach((socket) => {
    const client = clients.get(socket);

    if (client) {
      client.roomCode = null;
    }

    send(socket, {
      type: "room_closed",
      message,
    });
  });

  rooms.delete(room.code);
}

function handleStartedPlayerExit(room, player, reasonMessage) {
  const wasCurrentTurn = getCurrentTurnColor(room) === player.colorIndex;

  player.connected = false;

  const activePlayers = room.players.filter((entry) => entry.connected);

  if (activePlayers.length <= 1) {
    if (activePlayers.length === 1) {
      room.game.winnerColorIndex = activePlayers[0].colorIndex;
      room.game.pendingRollValue = null;
      room.game.statusText = `${activePlayers[0].name} wins because other players left.`;
      room.sixRollStreak = 0;
    } else {
      room.game.statusText = "Game ended because all players left.";
    }

    return;
  }

  room.game.statusText = reasonMessage;

  if (wasCurrentTurn) {
    room.game.pendingRollValue = null;
    advanceTurn(room);
  }
}

function handleRoll(room, client) {
  const player = room.players.find((entry) => entry.id === client.id);

  if (!player || room.started === false) {
    return;
  }

  const currentTurnColorIndex = getCurrentTurnColor(room);

  if (
    player.colorIndex !== currentTurnColorIndex ||
    room.game.pendingRollValue !== null ||
    room.game.winnerColorIndex !== null
  ) {
    return;
  }

  const diceValue = Math.floor(Math.random() * 6) + 1;
  room.game.lastDiceValue = diceValue;

  if (diceValue === 6) {
    room.sixRollStreak += 1;
  } else {
    room.sixRollStreak = 0;
  }

  if (room.sixRollStreak === 3) {
    room.game.pendingRollValue = null;
    room.game.statusText = `${player.name} rolled three 6s. Turn skipped.`;
    advanceTurn(room);
    return;
  }

  const validMoves = getMovableTokens(room, player.colorIndex, diceValue);

  if (validMoves.length === 0) {
    room.game.pendingRollValue = null;
    room.game.statusText = `${player.name} rolled ${diceValue} but cannot move.`;
    advanceTurn(room);
    return;
  }

  room.game.pendingRollValue = diceValue;
  room.game.statusText = `${player.name} rolled ${diceValue}. Choose a token.`;
}

function moveToken(room, colorIndex, tokenIndex) {
  const game = room.game;
  const rollValue = game.pendingRollValue;
  const currentProgress = game.lastValues[colorIndex][tokenIndex];
  let capture = false;
  let finished = false;

  if (currentProgress === 0) {
    game.lastValues[colorIndex][tokenIndex] = 1;
    game.positions[colorIndex][tokenIndex] = ROUTES[colorIndex][1];
  } else {
    const nextProgress = currentProgress + rollValue;

    if (nextProgress === 57) {
      game.lastValues[colorIndex][tokenIndex] = 58;
      game.positions[colorIndex][tokenIndex] = 100;
      game.finishs[colorIndex][tokenIndex] = 1;
      finished = true;
    } else {
      game.lastValues[colorIndex][tokenIndex] = nextProgress;
      game.positions[colorIndex][tokenIndex] = ROUTES[colorIndex][nextProgress];
    }
  }

  if (!finished) {
    const landingCell = game.positions[colorIndex][tokenIndex];

    if (!SAFE_CELLS.has(landingCell)) {
      for (let enemyColor = 0; enemyColor < 4; enemyColor += 1) {
        if (enemyColor === colorIndex) {
          continue;
        }

        for (let enemyToken = 0; enemyToken < 4; enemyToken += 1) {
          if (game.positions[enemyColor][enemyToken] === landingCell) {
            game.positions[enemyColor][enemyToken] =
              INITIAL_POSITIONS[enemyColor][enemyToken];
            game.lastValues[enemyColor][enemyToken] = 0;
            game.finishs[enemyColor][enemyToken] = 0;
            capture = true;
          }
        }
      }
    }
  }

  const finishedCount = game.finishs[colorIndex].filter(Boolean).length;

  return {
    capture,
    finished,
    winner: finishedCount === 4,
  };
}

function handleMove(room, client, tokenIndex) {
  const player = room.players.find((entry) => entry.id === client.id);

  if (
    !player ||
    room.started === false ||
    room.game.pendingRollValue === null ||
    room.game.winnerColorIndex !== null
  ) {
    return;
  }

  const currentTurnColorIndex = getCurrentTurnColor(room);

  if (player.colorIndex !== currentTurnColorIndex) {
    return;
  }

  const validMoves = getMovableTokens(
    room,
    player.colorIndex,
    room.game.pendingRollValue
  );

  if (!validMoves.includes(tokenIndex)) {
    return;
  }

  const rolledValue = room.game.pendingRollValue;
  const result = moveToken(room, player.colorIndex, tokenIndex);
  room.game.pendingRollValue = null;

  if (result.winner) {
    room.game.winnerColorIndex = player.colorIndex;
    room.game.statusText = `${player.name} wins the game.`;
    room.sixRollStreak = 0;
    return;
  }

  if (rolledValue === 6) {
    room.game.statusText = `${player.name} rolled 6 and plays again.`;
    return;
  }

  if (result.capture) {
    room.sixRollStreak = 0;
    room.game.statusText = `${player.name} captured a token and plays again.`;
    return;
  }

  advanceTurn(room);
}

function removeSocketFromRoom(room, socket) {
  const client = clients.get(socket);
  const playerId = client?.id;

  room.sockets.delete(socket);

  if (!room.started) {
    room.players = room.players.filter((player) => player.id !== playerId);

    room.players.forEach((player, index) => {
      player.colorIndex = index;
    });

    if (room.players.length > 0 && room.hostId === playerId) {
      room.hostId = room.players[0].id;
    }

    if (room.players.length === 0) {
      rooms.delete(room.code);
    }

    return;
  }

  const player = room.players.find((entry) => entry.id === playerId);

  if (player) {
    handleStartedPlayerExit(room, player, `${player.name} disconnected.`);
  }
}

function handleMessage(socket, rawMessage) {
  let payload;

  try {
    payload = JSON.parse(rawMessage.toString());
  } catch (error) {
    send(socket, { type: "error", message: "Invalid message payload." });
    return;
  }

  const client = clients.get(socket);

  if (!client) {
    return;
  }

  if (payload.type === "create_room") {
    if (client.roomCode) {
      send(socket, { type: "error", message: "You are already in a room." });
      return;
    }

    const room = createRoomState(client, payload.name?.trim());
    room.game.statusText = `Share the room code and wait for ${MIN_PLAYERS}-${MAX_PLAYERS} players.`;
    broadcastRoom(room);
    return;
  }

  if (payload.type === "join_room") {
    if (client.roomCode) {
      send(socket, { type: "error", message: "You are already in a room." });
      return;
    }

    const roomCode = String(payload.roomCode || "").trim().toUpperCase();
    const room = rooms.get(roomCode);

    if (!room) {
      send(socket, { type: "error", message: "Room not found." });
      return;
    }

    if (room.started) {
      send(socket, { type: "error", message: "Game already started." });
      return;
    }

    if (room.players.length >= MAX_PLAYERS) {
      send(socket, { type: "error", message: "Room is full." });
      return;
    }

    addPlayerToRoom(room, client, payload.name?.trim());
    room.game.statusText = `${room.players.length}/${MAX_PLAYERS} players joined.`;
    broadcastRoom(room);
    return;
  }

  if (!client.roomCode) {
    send(socket, { type: "error", message: "Join a room first." });
    return;
  }

  const room = rooms.get(client.roomCode);

  if (!room) {
    send(socket, { type: "error", message: "Room no longer exists." });
    client.roomCode = null;
    return;
  }

  if (payload.type === "start_game") {
    if (client.id !== room.hostId) {
      send(socket, { type: "error", message: "Only the host can start." });
      return;
    }

    if (room.players.length < MIN_PLAYERS) {
      send(socket, {
        type: "error",
        message: `At least ${MIN_PLAYERS} players are required.`,
      });
      return;
    }

    startGame(room);
    broadcastRoom(room);
    return;
  }

  if (payload.type === "quit_room") {
    const player = room.players.find((entry) => entry.id === client.id);

    if (!player) {
      return;
    }

    room.sockets.delete(socket);
    client.roomCode = null;

    send(socket, {
      type: "left_room",
      message: "You left the room.",
    });

    if (!room.started) {
      room.players = room.players.filter((entry) => entry.id !== client.id);
      room.players.forEach((entry, index) => {
        entry.colorIndex = index;
      });

      if (room.players.length === 0) {
        rooms.delete(room.code);
        return;
      }

      if (room.hostId === client.id) {
        room.hostId = room.players[0].id;
      }

      room.game.statusText = `${player.name} left the room.`;
      broadcastRoom(room);
      return;
    }

    if (room.hostId === client.id) {
      const nextHost = room.players.find(
        (entry) => entry.id !== client.id && entry.connected
      );

      if (nextHost) {
        room.hostId = nextHost.id;
      }
    }

    handleStartedPlayerExit(room, player, `${player.name} quit the game.`);
    broadcastRoom(room);
    return;
  }

  if (payload.type === "stop_room") {
    if (client.id !== room.hostId) {
      send(socket, { type: "error", message: "Only the host can stop the game." });
      return;
    }

    closeRoom(room, "The host stopped the game.");
    return;
  }

  if (payload.type === "roll_dice") {
    handleRoll(room, client);
    broadcastRoom(room);
    return;
  }

  if (payload.type === "move_token") {
    handleMove(room, client, Number(payload.tokenIndex));
    broadcastRoom(room);
  }
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.join(ROOT, pathname);

  if (!filePath.startsWith(ROOT)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    const extension = path.extname(filePath);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
    });
    response.end(content);
  });
});

const websocketServer = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  websocketServer.handleUpgrade(request, socket, head, (ws) => {
    websocketServer.emit("connection", ws, request);
  });
});

websocketServer.on("connection", (socket) => {
  const client = {
    id: crypto.randomUUID(),
    roomCode: null,
    socket,
  };

  clients.set(socket, client);
  send(socket, { type: "welcome", clientId: client.id });

  socket.on("message", (message) => {
    handleMessage(socket, message);
  });

  socket.on("close", () => {
    const currentClient = clients.get(socket);

    if (currentClient?.roomCode) {
      const room = rooms.get(currentClient.roomCode);

      if (room) {
        removeSocketFromRoom(room, socket);

        if (rooms.has(room.code)) {
          broadcastRoom(room);
        }
      }
    }

    clients.delete(socket);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Ludo server listening on http://${HOST}:${PORT}`);
});
