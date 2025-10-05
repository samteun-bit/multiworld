# Multiplayer World 2

3D 멀티플레이어 게임 - WebRTC와 Three.js 기반 P2P 게임

## 기능

- 🎮 WASD 이동, 스페이스 점프
- 🌐 WebRTC P2P 연결 (호스트-클라이언트 구조)
- 🎨 Three.js 3D 렌더링
- 🚪 방 생성/참가 시스템
- ⚙️ 설정 UI (그래픽 품질, 전체화면, 마우스 감도)

## 시작하기

### 로컬 개발

1. 의존성 설치:
```bash
npm install
```

2. 시그널링 서버 실행:
```bash
npm run server
```

3. 개발 서버 실행 (새 터미널에서):
```bash
npm run dev
```

4. 브라우저에서 `http://localhost:3000` 접속

### 게임 플레이 방법

1. **방 만들기**: "Create Room" 클릭 → 생성된 방 코드를 친구에게 공유
2. **방 참가하기**: 친구로부터 받은 방 코드 입력 → "Join Room" 클릭
3. **컨트롤**:
   - `W/A/S/D`: 이동
   - `Space`: 점프
   - `ESC`: 설정 열기

## 배포

GitHub Pages에 자동 배포됩니다:
1. GitHub 저장소에 푸시
2. GitHub Actions가 자동으로 빌드 및 배포

**주의**: 시그널링 서버는 별도 호스팅 필요 (Render, Railway 등)

## 프로젝트 구조

```
├── src/
│   ├── game/          # 게임 로직 (플레이어, 물리)
│   ├── network/       # WebRTC 네트워크 관리
│   ├── renderer/      # Three.js 렌더링
│   ├── ui/            # UI 관리
│   └── main.js        # 메인 엔트리
├── server/
│   └── signaling.js   # WebRTC 시그널링 서버
└── index.html         # HTML 템플릿
```

## 기술 스택

- **프론트엔드**: Vite, Three.js, SimplePeer
- **백엔드**: Node.js, WebSocket (ws)
- **배포**: GitHub Pages (클라이언트), Render/Railway (시그널링 서버)
