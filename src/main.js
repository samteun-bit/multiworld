import { GameRenderer } from './renderer/GameRenderer.js';
import { Player } from './game/Player.js';
import { NetworkManager } from './network/NetworkManager.js';
import { UIManager } from './ui/UIManager.js';

class Game {
  constructor() {
    this.renderer = null;
    this.player = null;
    this.network = null;
    this.ui = null;
    this.players = new Map();
    this.isHost = false;
    this.gameStarted = false;
  }

  init() {
    this.renderer = new GameRenderer();
    this.ui = new UIManager(this);
    this.network = new NetworkManager(this);

    console.log('Game initialized');
  }

  startGame(isHost, roomCode = null) {
    this.isHost = isHost;
    this.gameStarted = true;

    // Create local player
    this.player = new Player('local', true);
    this.renderer.addPlayer(this.player);

    // Setup controls
    this.setupControls();

    // Start render loop
    this.renderer.animate();

    // Start game state synchronization for host
    if (isHost && this.network) {
      this.network.startGameStateSync();
    }

    console.log(`Game started as ${isHost ? 'Host' : 'Client'}`);
  }

  setupControls() {
    const keys = {};

    window.addEventListener('keydown', (e) => {
      keys[e.key.toLowerCase()] = true;

      // Movement
      if (keys['w'] || keys['a'] || keys['s'] || keys['d'] || keys[' ']) {
        this.player.handleInput(keys);

        // Send movement to other players
        if (this.network) {
          this.network.sendPlayerUpdate({
            id: this.player.id,
            position: this.player.mesh.position,
            rotation: this.player.mesh.rotation
          });
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.key.toLowerCase()] = false;
    });
  }

  addRemotePlayer(id) {
    const player = new Player(id, false);
    this.players.set(id, player);
    this.renderer.addPlayer(player);

    // Update player count in UI
    if (this.ui) {
      this.ui.updatePlayerCount();
    }
  }

  removeRemotePlayer(id) {
    const player = this.players.get(id);
    if (player) {
      this.renderer.removePlayer(player);
      this.players.delete(id);

      // Update player count in UI
      if (this.ui) {
        this.ui.updatePlayerCount();
      }
    }
  }

  updateRemotePlayer(data) {
    const player = this.players.get(data.id);
    if (player) {
      player.updateFromNetwork(data);
    }
  }

  update(delta) {
    if (this.player) {
      this.player.update(delta);
    }
    this.players.forEach(player => player.update(delta));
  }
}

// Initialize game
const game = new Game();
game.init();

// Export for debugging
window.game = game;
