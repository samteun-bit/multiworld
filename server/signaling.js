import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

const rooms = new Map();

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

wss.on('connection', (ws) => {
  console.log('New client connected');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());

      switch (data.type) {
        case 'create-room':
          handleCreateRoom(ws, data);
          break;
        case 'join-room':
          handleJoinRoom(ws, data);
          break;
        case 'signal':
          handleSignal(ws, data);
          break;
        case 'leave-room':
          handleLeaveRoom(ws);
          break;
      }
    } catch (error) {
      console.error('Error parsing message:', error);
    }
  });

  ws.on('close', () => {
    handleLeaveRoom(ws);
    console.log('Client disconnected');
  });
});

function handleCreateRoom(ws, data) {
  const roomCode = generateRoomCode();

  rooms.set(roomCode, {
    host: ws,
    clients: new Set(),
    createdAt: Date.now()
  });

  ws.roomCode = roomCode;
  ws.isHost = true;

  ws.send(JSON.stringify({
    type: 'room-created',
    roomCode: roomCode
  }));

  console.log(`Room created: ${roomCode}`);
}

function handleJoinRoom(ws, data) {
  const { roomCode } = data;
  const room = rooms.get(roomCode);

  if (!room) {
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Room not found'
    }));
    return;
  }

  // Add client to room
  room.clients.add(ws);
  ws.roomCode = roomCode;
  ws.isHost = false;

  // Notify host about new client
  room.host.send(JSON.stringify({
    type: 'peer-joined',
    peerId: getClientId(ws)
  }));

  // Notify client to connect to host
  ws.send(JSON.stringify({
    type: 'room-joined',
    roomCode: roomCode,
    shouldInitiate: true
  }));

  console.log(`Client joined room: ${roomCode}`);
}

function handleSignal(ws, data) {
  const { roomCode, targetId, signal } = data;
  const room = rooms.get(roomCode);

  if (!room) return;

  // Forward signal to target peer
  if (ws.isHost) {
    // Host sending to client
    const targetClient = Array.from(room.clients).find(
      client => getClientId(client) === targetId
    );
    if (targetClient) {
      targetClient.send(JSON.stringify({
        type: 'signal',
        signal: signal,
        peerId: 'host'
      }));
    }
  } else {
    // Client sending to host
    room.host.send(JSON.stringify({
      type: 'signal',
      signal: signal,
      peerId: getClientId(ws)
    }));
  }
}

function handleLeaveRoom(ws) {
  if (!ws.roomCode) return;

  const room = rooms.get(ws.roomCode);
  if (!room) return;

  if (ws.isHost) {
    // Host left, notify all clients and close room
    room.clients.forEach(client => {
      client.send(JSON.stringify({
        type: 'host-left'
      }));
    });
    rooms.delete(ws.roomCode);
    console.log(`Room closed: ${ws.roomCode}`);
  } else {
    // Client left, notify host
    room.clients.delete(ws);
    room.host.send(JSON.stringify({
      type: 'peer-left',
      peerId: getClientId(ws)
    }));
    console.log(`Client left room: ${ws.roomCode}`);
  }
}

function getClientId(ws) {
  // Simple ID based on connection time
  if (!ws.clientId) {
    ws.clientId = `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  return ws.clientId;
}

console.log(`Signaling server running on port ${PORT}`);
