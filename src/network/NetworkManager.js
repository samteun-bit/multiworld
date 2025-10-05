import SimplePeer from 'simple-peer';

export class NetworkManager {
  constructor(game) {
    this.game = game;
    this.ws = null;
    this.peers = new Map();
    this.roomCode = null;
    this.isHost = false;

    // Use production server, fallback to localhost for development
    this.signalingServer = window.location.hostname === 'localhost'
      ? 'ws://localhost:8080'
      : 'wss://multiworld-signaling.onrender.com';
  }

  connect() {
    this.ws = new WebSocket(this.signalingServer);

    this.ws.onopen = () => {
      console.log('Connected to signaling server');
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleSignalingMessage(data);
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    this.ws.onclose = () => {
      console.log('Disconnected from signaling server');
    };
  }

  createRoom() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.connect();
      // Wait for connection before creating room
      this.ws.onopen = () => {
        this.ws.send(JSON.stringify({ type: 'create-room' }));
      };
    } else {
      this.ws.send(JSON.stringify({ type: 'create-room' }));
    }
    this.isHost = true;
  }

  joinRoom(roomCode) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.connect();
      // Wait for connection before joining room
      this.ws.onopen = () => {
        this.ws.send(JSON.stringify({
          type: 'join-room',
          roomCode: roomCode
        }));
      };
    } else {
      this.ws.send(JSON.stringify({
        type: 'join-room',
        roomCode: roomCode
      }));
    }
    this.isHost = false;
  }

  handleSignalingMessage(data) {
    switch (data.type) {
      case 'room-created':
        this.roomCode = data.roomCode;
        console.log('Room created:', this.roomCode);
        if (this.game.ui) {
          this.game.ui.onRoomCreated(this.roomCode);
        }
        break;

      case 'room-joined':
        this.roomCode = data.roomCode;
        console.log('Joined room:', this.roomCode);
        // Client initiates connection to host
        this.createPeerConnection('host', true);
        break;

      case 'peer-joined':
        console.log('Peer joined:', data.peerId);
        // Host creates connection for new peer
        this.createPeerConnection(data.peerId, false);
        break;

      case 'signal':
        this.handleSignal(data.peerId, data.signal);
        break;

      case 'peer-left':
        console.log('Peer left:', data.peerId);
        this.removePeer(data.peerId);
        break;

      case 'host-left':
        console.log('Host left the room');
        alert('Host has left the game');
        window.location.reload();
        break;

      case 'error':
        console.error('Signaling error:', data.message);
        alert(data.message);
        break;
    }
  }

  createPeerConnection(peerId, initiator) {
    const peer = new SimplePeer({
      initiator: initiator,
      trickle: true
    });

    peer.on('signal', (signal) => {
      // Send signal to other peer via signaling server
      this.ws.send(JSON.stringify({
        type: 'signal',
        roomCode: this.roomCode,
        targetId: peerId,
        signal: signal
      }));
    });

    peer.on('connect', () => {
      console.log('Peer connected:', peerId);
      this.game.addRemotePlayer(peerId);
    });

    peer.on('data', (data) => {
      const message = JSON.parse(data.toString());
      this.handlePeerMessage(peerId, message);
    });

    peer.on('close', () => {
      console.log('Peer disconnected:', peerId);
      this.removePeer(peerId);
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
    });

    this.peers.set(peerId, peer);
  }

  handleSignal(peerId, signal) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.signal(signal);
    }
  }

  handlePeerMessage(peerId, message) {
    switch (message.type) {
      case 'player-update':
        this.game.updateRemotePlayer(message.data);
        break;
      case 'game-state':
        // Handle full game state sync (for new players)
        if (message.players) {
          message.players.forEach(playerData => {
            if (playerData.id !== this.game.player.id) {
              if (!this.game.players.has(playerData.id)) {
                this.game.addRemotePlayer(playerData.id);
              }
              this.game.updateRemotePlayer(playerData);
            }
          });
        }
        break;
    }
  }

  sendPlayerUpdate(data) {
    const message = {
      type: 'player-update',
      data: data
    };

    // Send to all connected peers
    this.peers.forEach((peer, peerId) => {
      if (peer.connected) {
        peer.send(JSON.stringify(message));
      }
    });
  }

  sendGameState() {
    // Host sends full game state to new players
    if (!this.isHost) return;

    const players = [this.game.player.getNetworkData()];
    this.game.players.forEach(player => {
      players.push(player.getNetworkData());
    });

    const message = {
      type: 'game-state',
      players: players
    };

    this.peers.forEach((peer, peerId) => {
      if (peer.connected) {
        peer.send(JSON.stringify(message));
      }
    });
  }

  startGameStateSync() {
    // Send game state updates at regular intervals (for new players)
    if (this.isHost) {
      setInterval(() => {
        if (this.peers.size > 0) {
          this.sendGameState();
        }
      }, 1000); // Send full state every second for synchronization
    }
  }

  removePeer(peerId) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.destroy();
      this.peers.delete(peerId);
    }
    this.game.removeRemotePlayer(peerId);
  }

  disconnect() {
    // Close all peer connections
    this.peers.forEach((peer) => {
      peer.destroy();
    });
    this.peers.clear();

    // Close WebSocket
    if (this.ws) {
      this.ws.send(JSON.stringify({ type: 'leave-room' }));
      this.ws.close();
    }
  }
}
