"""Local segmentation for the two-drink demo, with a persistent model."""
import base64
import json
import sys
from pathlib import Path
from contextlib import redirect_stdout

with redirect_stdout(sys.stderr):
    import cv2
    import numpy as np
    import torch
    from ultralytics import YOLO
    torch.set_num_threads(3)
    cv2.setNumThreads(1)
    model = YOLO(Path(__file__).with_name('yolo11n-seg.pt'))


def detect(frame):
    with redirect_stdout(sys.stderr):
        result = model(frame, imgsz=416, device='cpu', classes=[39, 40, 41],
                       conf=0.23, iou=0.45, agnostic_nms=True, verbose=False)[0]
    candidates = []
    if result.masks is not None:
        for mask, box in zip(result.masks.xy, result.boxes):
            candidates.append((mask, int(box.cls.item()) == 39, False))
    # A can has no dedicated class here. Keep shape proposals provisional.
    if len(candidates) < 3:
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
        saturated = cv2.inRange(hsv, (0, 100, 48), (179, 255, 255))
        saturated = cv2.morphologyEx(saturated, cv2.MORPH_OPEN, np.ones((3,3), np.uint8))
        saturated = cv2.morphologyEx(saturated, cv2.MORPH_CLOSE, np.ones((7,7), np.uint8))
        contours, _ = cv2.findContours(saturated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        # A silver can or dark coffee bottle may have very little saturation.
        lines = cv2.Canny(cv2.GaussianBlur(frame, (5, 5), 0), 42, 105)
        outline = cv2.morphologyEx(lines, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        neutral, _ = cv2.findContours(outline, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        silver = cv2.inRange(hsv, (0, 0, 65), (179, 22, 255))
        silver = cv2.morphologyEx(silver, cv2.MORPH_CLOSE, np.ones((5,5), np.uint8))
        cans, _ = cv2.findContours(silver, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        containers = []
        for contour in [*neutral, *cans]:
            x, y, w, h = cv2.boundingRect(contour)
            area = cv2.contourArea(contour)
            if h > w*1.45 and area > w*h*.66 and x > 1 and y > 1 and x+w < frame.shape[1]-1 and y+h < frame.shape[0]-1:
                containers.append(contour)
        contours = sorted([*containers, *contours], key=cv2.contourArea, reverse=True)
        for contour in contours:
            if len(candidates) >= 3:
                break
            x, y, w, h = cv2.boundingRect(contour)
            if w*h < frame.size*.004 or w*h > frame.size*.07 or min(w,h)<10:
                continue
            (_, _), (a,b), _ = cv2.minAreaRect(contour)
            if not 1.25 < max(a,b)/max(1,min(a,b)) < 5 or cv2.contourArea(contour)<a*b*.46:
                continue
            def overlaps(other):
                i,j,u,v = cv2.boundingRect(other)
                area = max(0,min(i+u,x+w)-max(i,x))*max(0,min(j+v,y+h)-max(j,y))
                return area > min(w*h,u*v)*.35
            if not any(overlaps(other) for other, _, _ in candidates):
                candidates.append((contour.reshape(-1,2), True, True))
    objects = []
    for mask, bottle, proposed in candidates:
        if len(mask) < 4 or cv2.contourArea(mask) < frame.size / 1000:
            continue
        poly = cv2.approxPolyDP(mask, 0.009 * cv2.arcLength(mask, True), True)
        if len(poly) < 3:
            continue
        x, y, w, h = cv2.boundingRect(mask)
        if min(w, h) < 7:
            continue
        region = np.zeros(frame.shape[:2], dtype=np.uint8)
        cv2.fillPoly(region, [mask.astype(np.int32)], 255)
        color = cv2.mean(frame, mask=region)[:3]
        lines = cv2.Canny(frame[y:y+h, x:x+w], 70, 145)
        ys, xs = np.nonzero(lines & region[y:y+h, x:x+w])
        edges = np.column_stack([xs+x, ys+y])
        stride = max(1, (len(edges)+119)//120)
        (_, _), (a, b), angle = cv2.minAreaRect(mask)
        axis = angle if b > a else 90-angle
        tilt = abs((axis+90) % 180 - 90)
        objects.append(dict(bottle=bottle, proposed=proposed, x=x+w/2, y=y+h/2,
                            w=w, h=h, tilt=round(tilt), color=list(map(round, color)),
                            points=poly.reshape(-1, 2).round().astype(int).tolist(),
                            edges=edges[::stride].tolist()))
    return objects


detect(np.zeros((288, 512, 3), dtype=np.uint8))
print('READY', flush=True)
for line in sys.stdin:
    try:
        data = np.frombuffer(base64.b64decode(line), dtype=np.uint8)
        image = cv2.imdecode(data, cv2.IMREAD_COLOR)
        print(json.dumps(detect(image), separators=(',', ':')), flush=True)
    except Exception as error:
        print(str(error), file=sys.stderr)
        print('[]', flush=True)
