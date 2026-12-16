# Lab Auto Guide — Wet Lab in the Loop

**해커톤** · [Ralphthon Physical with OpenAI @EO BOLD](https://luma.com/nkyjwep2) · 2026년 12월 15일 · 트랙 3 Even Realities G2 Studio

## 팀원

| Seung Jun Lee | Sungmin Park | Damin Kim | Yunju Kim |
| :---: | :---: | :---: | :---: |
| 도메인 지식 기반 프로젝트 기획 및 전체 흐름 설계 | 발표 영상 제작 및 현장 시연 지원 | 프로토타입 개발 및 현장 데모 시연 | 작업 흐름 구체화 및 발표 자료 정리 |
| [LinkedIn ↗](https://www.linkedin.com/in/seung-jun-lee-a42920245/) | [LinkedIn ↗](https://www.linkedin.com/in/sungmin-park-2004a2229/) | [LinkedIn ↗](https://www.linkedin.com/in/damino/) | [LinkedIn ↗](https://www.linkedin.com/in/yunju-k) |

기존 실험실의 장비와 작업자를 AI에 연결하는 Even G2 프로토타입입니다. 작업자는 글래스에서 물체의 위치와 다음 동작을 한 단계씩 확인하며 양손으로 작업할 수 있습니다.

## 프로젝트 배경

C5R의 Facility-0에서는 프런티어 모델이 장비를 제어하고, 사람이 수행할 작업은 현장 작업자에게 지시합니다. Lab Auto Guide는 이 사례에서 **AI의 지시를 작업자의 눈앞까지 어떻게 전달할까?**라는 질문으로 출발했습니다. [참고 · C5R SciUniverse](https://c5r.net/sciuniverse/)

해커톤에서 제안한 방식은 작업대 카메라로 현장 상태를 파악하고, 처음 맡는 작업도 따라갈 수 있도록 Even G2에 **어떤 물체를 어디서 찾고 다음에 무엇을 할지** 한 단계씩 보여주는 것입니다. 작업자는 양손으로 작업하면서 필요한 내용을 묻거나 완료를 알릴 수 있습니다.

- [프로젝트 소개 영상 보기 (YouTube)](https://youtu.be/5MNwm00FAwE)
- [발표 자료 다운로드 · Wet Lab in the Loop (PPTX)](docs/Wet-Lab-in-the-Loop-Playback.pptx)

PowerPoint에서 슬라이드 쇼를 실행하면 7쪽의 14초 HUD 시연 영상이 자동으로 재생됩니다.

![Even G2 착용 시야에 작업대 좌표와 단계 안내가 표시되는 콘셉트](docs/images/g2-wearable-concept.png)

*발표 자료 5쪽의 G2 착용 콘셉트 이미지.*

## 발표 요약

- **문제** — AI가 가설을 세우고 결과를 예측해도 새 측정값은 실제 실험에서 얻어야 합니다. 작업이 자주 바뀌는 실험실에서는 전용 로봇을 도입하고 동작을 다시 설정하는 비용과 시간도 고려해야 합니다.
- **제안** — AI가 실험을 설계하고, 사람이 글래스 안내를 보며 기존 장비로 실행합니다. 장비의 측정값을 기록에 연결해 후속 실험을 제안하는 흐름을 지향합니다.
- **발표 시연** — G2 시뮬레이션에서 지정된 접시를 찾고 라벨을 대조한 뒤 음성으로 완료를 보고합니다. 작업자의 완료 보고와 장비의 측정 원자료는 별도로 다룹니다.

장비 측정값 수집과 후속 실험 설계는 발표에서 제안한 방향입니다. 이 저장소에는 좌표 안내, 질문 응답, 카메라 기반 물체 인식, 작업자 확인을 시연하는 프로토타입이 들어 있습니다.

| 실험실 자동화 로봇 예시 | 안내에 사용하는 Even G2 |
| --- | --- |
| ![실험대 앞에서 작업하는 로봇팔의 가상 이미지](docs/images/lab-robot-concept.png) | ![Even G2 글래스 제품 이미지](docs/images/even-g2-hardware.png) |
| 발표 3쪽 · 장비 연동과 작업 재설정 비용을 설명하는 가상 이미지 | 발표 9쪽 · 기존 실험실에서 작업자에게 안내를 전달하는 글래스 |

### 발표 자료의 G2 시뮬레이션

| 대상 위치 확인 | 라벨 대조 | 음성 완료 보고 |
| --- | --- | --- |
| ![대상 접시가 있는 칸을 강조한 화면](docs/images/hud-find-target.png) | ![접시와 대조할 라벨을 표시한 화면](docs/images/hud-check-label.png) | ![작업자의 완료 보고가 표시된 화면](docs/images/hud-report-completion.png) |

*발표 자료 6쪽의 시연 화면. 아래 카메라 데모는 커피병, 사이다 캔, 종이컵으로 물체 인식과 단계 안내를 시연합니다.*

![G2에서 장비가 있는 작업대 좌표를 강조한 HUD 영상 미리보기](docs/images/hud-video-preview.png)

*발표 자료 7쪽의 HUD 영상 미리보기. 전체 장면은 PPTX 슬라이드 쇼에서 볼 수 있습니다.*

## 해커톤 현장 데모

현장에서 책상을 2×4 작업대로 나누고 커피병과 종이컵을 배치했습니다. 왼쪽 사진을 다시 입력했을 때 G2 시뮬레이터에 표시된 인식 결과가 오른쪽 화면입니다.

| 현장 작업대 사진 | G2 시뮬레이터의 인식 결과 |
| --- | --- |
| <a href="docs/images/hackathon-bench-overhead.jpg"><img src="docs/images/hackathon-bench-overhead.jpg" width="400" alt="위에서 촬영한 2×4 작업대와 커피병 한 개, 종이컵 두 개"></a> | <a href="docs/images/hackathon-hud-locations.png"><img src="docs/images/hackathon-hud-locations.png" width="400" alt="A3 커피병과 A1·B2 종이컵을 표시한 G2 시뮬레이터 화면"></a> |
| 커피병 1개와 종이컵 2개 | 커피병 **A3** · 종이컵 **A1**, **B2** |

### 작업 안내

작업자가 커피병을 집었다고 탭으로 확인하면 B2 컵에 따르라는 안내가 표시됩니다.

| 1. A3 커피병 집기 | 2. B2 컵에 따르기 |
| --- | --- |
| <a href="docs/images/hackathon-hud-pick.png"><img src="docs/images/hackathon-hud-pick.png" width="400" alt="A3 칸을 강조해 커피병을 집도록 안내하는 화면"></a> | <a href="docs/images/hackathon-hud-pour.png"><img src="docs/images/hackathon-hud-pour.png" width="400" alt="B2 칸을 강조해 컵에 커피를 따르도록 안내하는 화면"></a> |

<details>
<summary>커피병 위치를 바꾼 현장 사진</summary>

<img src="docs/images/hackathon-bench-angle.jpg" width="300" alt="커피병을 다른 칸에 놓은 해커톤 현장 작업대 사진">

</details>

## 아키텍처

### 카메라 기반 2×4 벤치 데모

`counter/`는 아이폰에서 받은 프레임을 맥에서 처리합니다. 인식 결과를 작업대 좌표로 변환하고, 관리자 지시와 작업자 확인에 따라 G2에 다음 동작을 표시합니다.

```mermaid
flowchart LR
    phone["아이폰 카메라"] -->|HTTPS JPEG| vision["맥 · YOLO11n-seg + OpenCV"]
    vision -->|물체 종류와 좌표| guide["Node.js · 물체 위치 확인과 단계 안내"]
    admin["관리자 웹"] -->|작업 지시와 컵 선택| guide
    guide -->|인식 결과와 미리보기| admin
    guide -->|SSE| sim["G2 시뮬레이터"]
    guide -->|SSE| relay["Even Hub 연결 서버"]
    relay -->|Even Hub SDK| glasses["G2 실기기"]
    sim -->|탭| guide
    glasses -->|탭| relay
    relay -->|작업자 확인| guide
```

| 구성 | 동작 | 코드 |
| --- | --- | --- |
| 촬영 | 110ms 간격으로 프레임 전송을 시도하고, 이전 요청이 처리 중이면 건너뜁니다. | [카메라 웹](counter/app.js) |
| 인식 | YOLO로 물체 윤곽을 찾고 OpenCV로 상판의 원근을 보정합니다. 물체가 놓인 위치를 A1–B4 칸으로 변환합니다. | [로컬 인식기](counter/detect.py) |
| 위치 확정과 안내 | 최근 450ms 안의 최대 3프레임에서 같은 종류와 칸이 2회 일치하면 표시합니다. 작업자가 집기와 따르기를 각각 확인하면 다음 단계로 넘어갑니다. | [상태 서버](counter/server.js), [안내 규칙](counter/guide.js) |
| 글래스 화면 | 시뮬레이터는 서버 이벤트를 구독합니다. 실기기용 페이지는 별도 연결 서버에서 상태를 읽고 Even Hub SDK로 텍스트와 도식을 표시합니다. | [시뮬레이터 브리지](bench/bridge.js), [실기기 서버](counter/device.js), [실기기 클라이언트](counter/device-client.js) |

### 멀티모달 판단과 음성 질문

- **POUR 프로토타입 (`drinks/`)** — 평소에는 맥에서 YOLO와 OpenCV로 용기를 찾고 기울임과 복귀를 추적합니다. 로컬 인식이 일정 시간 어려우면 Codex를 통해 OpenAI 모델로 최신 프레임과 최근 프레임 묶음을 보냅니다. 모델의 판단에 따라 현재 지시 유지, 다음 단계 진행, 다른 음료 감지 시 중지 안내를 표시합니다. 음성이나 텍스트 질문에는 질문과 가능한 경우 최신 프레임을 전달합니다. [서버](drinks/server.js) · [프레임 및 질문 입력](drinks/app.js) · [추적 로직](drinks/track.js)
- **카메라 없는 벤치 가이드 (`bench/`)** — 정해진 시나리오와 현재 단계에서 도구 위치, 방향, 확인 기준을 안내합니다. 음성은 지원 브라우저에서 텍스트로 변환합니다. 규칙으로 처리하기 어려운 질문에는 Codex를 사용합니다. [질문 및 상태 처리](bench/server.js)

<details>
<summary>참고 설계 도식 두 장</summary>

첫 번째 도식은 0.6초 간격의 이미지 5장으로 작업 상태를 판단하는 구상입니다. 현재 `drinks/`는 최대 5프레임을 보관하고, 필요한 경우 최신 프레임과 이전 프레임을 모델에 전달합니다.

<img src="docs/images/multimodal-workflow-reference.png" width="450" alt="아이폰 카메라, 멀티모달 모델, 작업 상태에 따른 G2 지시 분기 도식">

두 번째 도식은 맥의 로컬 인식을 기본으로 두고 인식이 어려운 경우와 음성 질문을 OpenAI 모델로 처리하는 흐름입니다. 이 경로는 `drinks/`에 구현되어 있으며, 위의 `counter/` 데모는 로컬 인식과 작업자 확인으로 진행합니다.

<img src="docs/images/hybrid-vision-reference.png" width="740" alt="YOLO와 OpenCV의 로컬 인식 및 OpenAI 보조 판단을 연결한 도식">

</details>

## 실행 가능한 데모

| 데모 | 실행 | 확인할 수 있는 기능 |
| --- | --- | --- |
| 카메라 없는 벤치 가이드 | `npm run bench` → [브라우저 시뮬레이션](http://127.0.0.1:5196/) | 미리 정의한 작업대에서 도구 위치, 놓는 방향, 확인 단계 안내. 텍스트 질문과 지원 브라우저의 음성 입력 |
| 카메라 기반 커피사이다 | `npm run counter` → [관리자 웹](http://127.0.0.1:5200/) | 아이폰 영상에서 커피병·파란 사이다 캔·종이컵을 인식하고, 2×4 작업대의 위치와 다음 동작을 안내 |
| G2 실기기 연결 | 카메라 데모를 켠 상태에서 `npm run device` → [Even Hub QR](http://127.0.0.1:5202/qr) | 카메라 데모와 같은 단계 안내를 G2에 전송하고 글래스 탭으로 진행 |

## 빠른 시작

Node.js 22에서 `npm ci`를 실행하세요. 카메라 없는 벤치 가이드는 `npm run bench`로 시작할 수 있습니다.

카메라 데모는 [Python 환경과 모델 설치 안내](counter/README.md)를 먼저 따라 주세요. 관리자 웹에서 아이폰 카메라 QR을 열고, 영상을 연결한 뒤 `B2 컵에 커피사이다 만들기`를 입력합니다. G2 시뮬레이터를 쓸 때는 URL을 `http://127.0.0.1:5200/hud`로 지정합니다.

커피병 집기 → 컵에 커피 따르기 → 사이다 캔 집기 → 컵에 사이다 따르기 순서로 안내합니다. 각 단계는 작업자가 글래스 탭이나 관리자 버튼으로 확인합니다.
