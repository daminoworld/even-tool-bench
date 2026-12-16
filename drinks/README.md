# POUR 로컬 인식

이 Mac에서는 even-tool에서 `npm run drinks`를 실행하고 http://127.0.0.1:5192/ 를 연다. 폰을 고정하고 음료 두 개 사이에 컵을 놓는다. 색상으로 찾은 후보는 배치 확인을 눌러 확정한다. 기울인 용기를 컵 위에 0.4초 이상 유지하고 원래 위치에 세워 두는 동작을 완료로 판단한다. 실제 액체의 양은 측정하지 않는다.

새 환경에서는 Node 22.18 이상, OpenSSL, uv가 필요하다. even-tool에서 npm 의존성을 설치하고 다음 명령을 실행한다.

```sh
cd drinks
uv venv --python 3.11 .vision
uv pip install --python .vision/bin/python -r requirements.txt
curl -fL https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n-seg.pt -o yolo11n-seg.pt
cd ..
npm run drinks
```

카메라 프레임은 맥의 YOLO11n-seg 및 OpenCV로 처리한다. 인식이 어렵거나 질문할 때는 로그인한 Codex CLI로 사진을 보낸다. 콘솔의 Local drink detector ready 메시지로 로컬 모델 준비를 확인한다.
