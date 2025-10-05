export class UIManager {
  constructor(game) {
    this.game = game;
    this.settings = {
      fullscreen: false,
      graphicsQuality: 'medium',
      mouseSensitivity: 1
    };

    this.initUI();
  }

  initUI() {
    // Main Menu Elements
    this.mainMenu = document.getElementById('main-menu');
    this.createRoomBtn = document.getElementById('create-room-btn');
    this.joinRoomBtn = document.getElementById('join-room-btn');
    this.settingsBtn = document.getElementById('settings-btn');
    this.roomCodeInput = document.getElementById('room-code-input');

    // In-Game UI Elements
    this.ingameUI = document.getElementById('ingame-ui');
    this.playerCount = document.getElementById('player-count');
    this.playersList = document.getElementById('players-list');

    // Room Code Display
    this.roomCodeDisplay = document.getElementById('room-code-display');
    this.roomCodeText = document.getElementById('room-code-text');

    // Settings Panel Elements
    this.settingsPanel = document.getElementById('settings-panel');
    this.fullscreenToggle = document.getElementById('fullscreen-toggle');
    this.graphicsQuality = document.getElementById('graphics-quality');
    this.mouseSensitivity = document.getElementById('mouse-sensitivity');
    this.closeSettingsBtn = document.getElementById('close-settings-btn');

    // Event Listeners
    this.createRoomBtn.addEventListener('click', () => this.onCreateRoom());
    this.joinRoomBtn.addEventListener('click', () => this.onJoinRoom());
    this.settingsBtn.addEventListener('click', () => this.showSettings());
    this.closeSettingsBtn.addEventListener('click', () => this.hideSettings());

    // Settings Event Listeners
    this.fullscreenToggle.addEventListener('change', (e) => {
      this.settings.fullscreen = e.target.checked;
      this.toggleFullscreen();
    });

    this.graphicsQuality.addEventListener('change', (e) => {
      this.settings.graphicsQuality = e.target.value;
      if (this.game.renderer) {
        this.game.renderer.setGraphicsQuality(e.target.value);
      }
    });

    this.mouseSensitivity.addEventListener('input', (e) => {
      this.settings.mouseSensitivity = parseFloat(e.target.value);
    });

    // ESC key to show/hide settings during game
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.game.gameStarted) {
        if (this.settingsPanel.classList.contains('hidden')) {
          this.showSettings();
        } else {
          this.hideSettings();
        }
      }
    });
  }

  onCreateRoom() {
    console.log('Creating room...');
    this.game.network.createRoom();
    this.game.startGame(true);
    this.showIngameUI();
  }

  onJoinRoom() {
    const roomCode = this.roomCodeInput.value.trim().toUpperCase();
    if (!roomCode) {
      alert('Please enter a room code');
      return;
    }

    console.log('Joining room:', roomCode);
    this.game.network.joinRoom(roomCode);
    this.game.startGame(false, roomCode);
    this.showIngameUI();
  }

  onRoomCreated(roomCode) {
    this.roomCodeText.textContent = roomCode;
    this.roomCodeDisplay.classList.remove('hidden');
  }

  showIngameUI() {
    this.mainMenu.classList.add('hidden');
    this.ingameUI.classList.remove('hidden');
    this.updatePlayerCount();
  }

  hideIngameUI() {
    this.ingameUI.classList.add('hidden');
    this.roomCodeDisplay.classList.add('hidden');
    this.mainMenu.classList.remove('hidden');
  }

  showSettings() {
    this.settingsPanel.classList.remove('hidden');
    // Pause game or lock controls here if needed
  }

  hideSettings() {
    this.settingsPanel.classList.add('hidden');
  }

  updatePlayerCount() {
    const count = 1 + this.game.players.size;
    this.playerCount.textContent = count;

    // Update players list
    this.playersList.innerHTML = '';

    // Add local player
    const localPlayerDiv = document.createElement('div');
    localPlayerDiv.textContent = `👤 You (${this.game.isHost ? 'Host' : 'Player'})`;
    localPlayerDiv.style.color = '#4CAF50';
    this.playersList.appendChild(localPlayerDiv);

    // Add remote players
    this.game.players.forEach((player, id) => {
      const playerDiv = document.createElement('div');
      playerDiv.textContent = `👤 Player ${id.substring(0, 8)}`;
      playerDiv.style.color = '#FF5722';
      this.playersList.appendChild(playerDiv);
    });
  }

  toggleFullscreen() {
    if (this.settings.fullscreen) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  showNotification(message, duration = 3000) {
    // Create notification element
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.position = 'absolute';
    notification.style.top = '100px';
    notification.style.left = '50%';
    notification.style.transform = 'translateX(-50%)';
    notification.style.background = 'rgba(0, 0, 0, 0.8)';
    notification.style.color = 'white';
    notification.style.padding = '15px 30px';
    notification.style.borderRadius = '5px';
    notification.style.fontSize = '16px';
    notification.style.zIndex = '1000';

    document.getElementById('ui-container').appendChild(notification);

    // Remove after duration
    setTimeout(() => {
      notification.remove();
    }, duration);
  }
}
