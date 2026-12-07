<h1 align="center">🛰️ Agent Station</h1>

<p align="center">
  <b>내 AI 코딩 에이전트들이 우주정거장의 우주비행사가 되어 일하는 모습을 실시간으로 보여 주는 픽셀 아트 관제실</b><br>
  Claude Code · Codex CLI 세션이 생각하고, 파일을 읽고, 코드를 고치고, 명령을 실행하는 모습을<br>
  정거장 모듈 사이를 오가는 귀여운 우주비행사로 보여 줍니다.
</p>

<p align="center">
  <img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-ff8fc8">
  <img alt="No dependencies" src="https://img.shields.io/badge/npm%20dependencies-0-a98bff">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-5ee6ff">
</p>

![정거장 전체 모습](docs/station.jpg)

## 왜 만들었나요

에이전트를 여러 개 동시에 돌리면 누가 바쁜지, 누가 막혔는지, 누가 내 답을 기다리는지 알기 어렵습니다.
Agent Station은 에이전트가 이미 남기는 세션 로그를 읽어서, 한눈에 보이는 우주정거장으로 바꿔 줍니다.

- **실시간** – Claude Code와 Codex CLI가 쓰는 로그를 그대로 따라갑니다. 플러그인도, API 키도 필요 없어요.
- **누가 나를 부르는지 바로 보여요** – 일을 마쳤거나 질문이 있는 우주비행사는 함교로 와서 경보등을 울립니다.
- **보조 탐사선** – Claude Code가 작업을 위임하면 서브에이전트가 작은 우주비행사로 따로 나타납니다.
- **가볍고 로컬 전용** – npm 의존성 0개의 작은 Node 서버가 `127.0.0.1`에서만 동작합니다.
- **팀과 함께** – Cloudflare에 정거장을 올리면 팀원 각자의 에이전트를 한 정거장에서 볼 수 있어요.

## 빠른 시작

```bash
cd agent-station
npm start        # http://localhost:4321 열기
```

**Node 18 이상**이면 됩니다. 설치할 것이 없어요. 최근 20분 안에 로그를 남긴 모든 Claude Code·Codex 세션이 보이고,
새 세션은 시작하자마자 에어록으로 들어옵니다.

지금 돌아가는 에이전트가 없다면 데모로 미리 볼 수 있어요.

```bash
npm run demo
```

## 정거장 둘러보기

| 하고 싶은 일 | 방법 |
|---|---|
| 화면 이동 | 드래그, 스크롤 |
| 확대·축소 | 핀치, ⌘/Ctrl + 스크롤, `+` `−` 버튼이나 키 |
| 전체 보기 | `⤢` 버튼이나 `0` 키 |
| 사령관(나) 움직이기 | ←→ / AD, 사다리는 ↑↓ / WS, 바닥을 클릭해도 걸어가요 |
| 소품 사용하기 | 가까이 가서 `Space` |
| 우주비행사 따라가기 | 캐릭터나 오른쪽 탑승자 명단을 클릭 (`Esc`로 해제) |

우주비행사를 클릭하면 지금 하는 일, 프로젝트, 브랜치, 모델, 폴더, 보조 탐사선, 최근 활동이 열립니다.

![우주비행사 상세 카드](docs/closeup.jpg)

### 함께 놀 거리

| 소품 | 위치 | 하는 일 |
|---|---|---|
| 🛏️ 수면 캡슐 | 수면 캡슐실 | 사령관이 누워서 쉬어요 |
| 🚨 경보등 | 도킹 베이 | 경보를 울려요 |
| 🚀 도킹 패널 | 상층 복도·수경 재배실 | 도킹 정렬 미니게임 (`3`) |
| 🪐 홀로그램 | 중앙 관측실 | 모듈별 인원을 보여 주는 미션 현황 (`1`) |
| 🖥️ 관제 콘솔 | 함교 | 모든 에이전트의 최근 교신을 모은 관제 로그 (`2`) |
| ⚡ 리액터 | 리액터실 | 출력을 올려요 |

오른쪽 위 **🔇 소리** 버튼으로 효과음을 켤 수 있어요. 효과음은 모두 Web Audio로 합성하기 때문에 음원 파일이 없습니다.

## 활동별로 가는 모듈

| 활동 | 모듈 | 언제 |
|---|---|---|
| 생각 중 | 🪐 중앙 관측실 | thinking, 새 프롬프트, 계획(`TodoWrite`), `ToolSearch` |
| 답변 작성 | 🔧 엔지니어링 랩 | 어시스턴트가 텍스트를 쓸 때, `SendMessage` |
| 파일 편집 | 🔧 엔지니어링 랩 | `Edit`, `Write`, `MultiEdit`, Codex `apply_patch` |
| 파일 읽기 | 💾 데이터 아카이브 | `Read`, `WebFetch`, `Skill`, `cat` / `sed -n` / `head` |
| 검색 중 | 💾 데이터 아카이브 | `Grep`, `Glob`, `LSP`, `WebSearch`, `rg` / `grep` / `find` |
| 명령 실행 | ⚡ 리액터실 | `Bash`, Codex 셸 호출 |
| MCP 호출 | 📡 통신 안테나실 | `mcp__서버__도구` 호출, Codex MCP 호출 |
| 작업 위임 | 🚀 도킹 베이 | `Task` / `Agent` (서브에이전트마다 우주비행사 한 명) |
| 응답 대기 | 🚨 함교 · 관제실 | 턴이 끝났거나 질문할 때 (`AskUserQuestion`, `ExitPlanMode`) |
| 쉬는 중 | 🛏️ 수면 캡슐실 | 턴이 끝나고 10분 동안 답이 없거나, 턴 중간에 90초 동안 로그가 없을 때 |

세션은 마지막 로그 이후 20분이 지나면 정거장을 떠납니다.
잠깐 결과를 확인하는 정도의 활동 전환에는 자리에 머물고, 새 활동이 1.5초(생각은 3초) 이상 이어질 때 이동해서
화면이 어지럽지 않아요.

## 로그 설정

상단의 **⚙ 로그 설정**에서 에이전트별로 켜고 끄기, 로그 폴더, 사령관 이름을 바꿀 수 있어요.
설정은 `~/.agent-station/config.json`에 저장됩니다(`--config <파일>`이나 `AGENT_STATION_CONFIG`로 위치 변경).

| 에이전트 | 기본 로그 폴더 |
|---|---|
| Claude Code | `~/.claude/projects/<project>/<session>.jsonl` (서브에이전트는 `<session>/subagents/`) |
| Codex CLI | `$CODEX_HOME/sessions/YYYY/MM/DD/rollout-*.jsonl` (기본 `~/.codex/sessions`) |

| 키 | 기본값 | 의미 |
|---|---|---|
| `port` | `4321` | HTTP 포트 (`--port <n>`도 가능) |
| `activeWindowMinutes` | `60` | 시작할 때 읽을 로그의 최근 변경 범위 |
| `idleAfterSeconds` | `90` | 턴 중간에 이만큼 조용하면 쉬는 중 |
| `restAfterMinutes` | `10` | 일을 마친 뒤 이만큼 기다리면 캡슐에서 잠들어요 |
| `goneAfterMinutes` | `20` | 이만큼 조용하면 정거장을 떠나요 |

## 팀 정거장 (Cloudflare)

팀원 각자가 **agent-station-client**를 실행하면 자기 에이전트를 Cloudflare에 올린 공용 정거장으로 보냅니다.

```bash
# 한 번만: 정거장을 Cloudflare에 올리기
cd cloud && npm install && npx wrangler login
npx wrangler secret put TEAM_KEY   # 긴 랜덤 키를 정해 팀에 공유
npm run deploy

# 각자: 내 에이전트 공유하기
npm run client                     # http://localhost:4322 에서 이름, 정거장 주소, 팀 키 설정
```

설정 페이지에서 세션이나 폴더를 **차단**하면 그 세션은 내 컴퓨터를 절대 떠나지 않아요.
팀 키 하나로 올리기와 보기를 모두 보호하므로, 믿을 수 있는 사람에게만 공유하세요.

## 동작 방식

```
~/.claude/projects/**.jsonl ─┐                        SSE /api/events
~/.codex/sessions/**.jsonl ──┼─▶ watcher ─▶ parsers ─▶ store ──────────────▶ 브라우저 캔버스
                             │   (tail)    (activity)  (agents)               (카메라, 스프라이트)
```

- `server/` – 로그 폴더를 폴링해서 새 줄을 읽고(`watcher.js`), 활동으로 바꾸고(`parsers/`, `activity.js`), 에이전트 상태를 SSE로 보냅니다(`store.js`).
- `client/office-map.js` – 정거장 평면도: 세 층의 데크, 사다리, 모듈, 소품 위치.
- `client/floor.js` – 별, 성운, 행성, 태양전지판, 선체, 모듈 벽을 한 번만 그리는 정적 레이어.
- `client/deck-details.js` – 반짝이는 별, 별똥별, 지나가는 셔틀, 안테나 비콘, 홀로그램, 리액터 맥동 같은 움직이는 부분.
- `client/office.js` – 카메라, 경로 찾기, 캐릭터와 말풍선 그리기.
- `scripts/draw-station-art.py` – 우주비행사, 소품, 활동 아이콘을 Pillow로 그리는 스크립트 (`npm run art`).

## 개인정보

Agent Station은 내 컴퓨터의 세션 로그만 읽고 `127.0.0.1`에서만 화면을 제공합니다. 외부로 요청을 보내거나 원격 측정을 하지 않아요.
서버는 `localhost`로 온 요청에만 답하고(DNS 리바인딩 방지), 설정 변경은 자기 페이지에서 보낸 JSON만 받습니다.
포트를 외부 네트워크에 열지 마세요.

## 개발

```bash
npm test         # 파서, 스토어, 평면도, 클라이언트, 팀 정거장 테스트 (node:test)
npm run demo     # 가상의 우주비행사로 화면 작업하기
npm run art      # 스프라이트 다시 그리기 (python3 + Pillow 필요)
```

평면도 테스트는 모든 자리가 비어 있고, 자기 모듈 안에 있으며, 에어록에서 걸어갈 수 있는지 확인합니다.

## 크레딧 · 라이선스

[MIT](LICENSE). [Agent Town](https://github.com/tobyilee/agent-town)(© 2026 Toby Lee)과 그 개조판
[agent-ship](https://github.com/gimseonjin/agent-ship)의 로그 감지·파서·팀 공유 구조를 바탕으로,
우주정거장 테마와 픽셀 아트, 화면을 새로 만들었습니다.
글꼴은 길형진 님의 [Pretendard](https://github.com/orioncactus/pretendard)이며 SIL Open Font License 1.1로 포함되어 있습니다.
