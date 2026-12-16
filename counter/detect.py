"""Overhead and oblique recognition for the 2 x 4 coffee bench."""
import base64
import json
import sys
from pathlib import Path
from contextlib import redirect_stdout

with redirect_stdout(sys.stderr):
    import cv2 as cv
    import numpy as np
    import torch
    from ultralytics import YOLO
    cv.setNumThreads(1)
    torch.set_num_threads(3)
    model = YOLO(Path(__file__).with_name('yolo11n-seg.pt'))

DEST = np.float32([[0,0],[499,0],[499,279],[0,279]])


def table_quad(mask,kernel):
    clean = cv.morphologyEx(mask,cv.MORPH_OPEN,np.ones((kernel,kernel),np.uint8))
    contours = cv.findContours(clean,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)[0]
    if not contours:
        return None
    largest = max(contours,key=cv.contourArea)
    if cv.contourArea(largest)<mask.size*.115 or len(cv.convexHull(largest))<4:
        return None
    box = (cv.approxPolyN(largest,4) if hasattr(cv,'approxPolyN') else
           cv.boxPoints(cv.minAreaRect(largest))).reshape(4,2).astype(np.float32)
    lengths = np.linalg.norm(box-np.roll(box,-1,axis=0),axis=1)
    if min(lengths)<75 or max(lengths)>max(mask.shape)*1.03:
        return None
    if lengths[0]+lengths[2]<lengths[1]+lengths[3]:
        box = np.roll(box,-1,axis=0)
    # A clipped short edge may simply follow the image border. Reconstruct
    # its far corner by extending the two long sides in the tabletop plane.
    height,width=mask.shape
    for i in (1,3):
        j=(i+1)%4
        for axis,limit in enumerate((width,height)):
            if not (max(box[i,axis],box[j,axis])<=1 or min(box[i,axis],box[j,axis])>=limit-2):
                continue
            near,far=i,j
            if np.linalg.norm(box[j]-box[(j+1)%4])>np.linalg.norm(box[i]-box[i-1]):
                near,far=j,i
            start=box[far^1]
            side=box[near^1]
            direction=box[far]-start
            across=start-side
            pair=np.column_stack([direction,-across])
            if abs(np.linalg.det(pair))<1:
                continue
            t,k=np.linalg.solve(pair,box[near]-start)
            if 1<t<2.15 and .6<k<1.65:
                box[far]=start+direction*t
    return box


def rectify(frame,mask,kernel=13):
    box=table_quad(mask,kernel)
    if box is None:
        return None
    matrix=cv.getPerspectiveTransform(box,DEST)
    desk=cv.warpPerspective(frame,matrix,(500,280))
    # The gray central handle is wider than a bottle. Search along the
    # long edges to tolerate a partly cropped bench in handheld video.
    gray=cv.cvtColor(desk,cv.COLOR_BGR2GRAY)
    def handle(strip):
        dark=((strip>37)&(strip<150)).mean(axis=0)
        score=np.convolve(dark,np.ones(90)/90,'valid')
        return max(score[60:355])
    top,bottom=handle(gray[:27]),handle(gray[-27:])
    if max(top,bottom)<.32 or abs(top-bottom)<.08:
        return None
    if top<bottom:
        matrix=cv.getPerspectiveTransform(np.roll(box,2,axis=0),DEST)
        desk=cv.rotate(desk,cv.ROTATE_180)
    if kernel==13 and np.mean(cv.cvtColor(desk[:95],cv.COLOR_BGR2GRAY)<150)>.33:
        retry=rectify(frame,mask,43)
        if retry is not None:
            return retry
    return matrix,desk


def infer(frame):
    with redirect_stdout(sys.stderr):
        result=model(frame,verbose=False,imgsz=512,conf=.13,classes=[39,40,41],device='cpu')[0]
    hsv=cv.cvtColor(frame,cv.COLOR_BGR2HSV)
    mask=cv.inRange(hsv,(0,0,145),(179,78,255))
    blue=cv.inRange(hsv,(88,65,45),(133,255,255))
    detections=[]
    if result.masks is not None:
        for contour,box in zip(result.masks.xy,result.boxes):
            if len(contour)<4:
                continue
            x,y,w,h=cv.boundingRect(contour)
            if min(w,h)<18 or max(w,h)>190:
                continue
            cv.fillPoly(mask,[contour.astype('int32')],0)
            lower=contour[contour[:,1]>y+h*.81]
            if len(lower)==0:
                continue
            # Use the footprint, since the cap can project into another cell.
            center=(lower[:,0].min()+lower[:,0].max())/2
            foot=(center,y+h-min(w*.26,h*.21))
            region=np.zeros_like(blue)
            cv.fillPoly(region,[contour.astype('int32')],255)
            if cv.mean(blue,mask=region)[0]>255*.12:
                kind='cider'
            elif int(box.cls.item())==39:
                kind='coffee'
            else:
                kind='cup'
            detections.append((box.conf.item()+1,kind,*foot))
    return mask,detections


def supplementary(desk):
    gray=cv.cvtColor(desk,cv.COLOR_BGR2GRAY)
    blue=cv.inRange(cv.cvtColor(desk,cv.COLOR_BGR2HSV),(88,37,74),(133,255,255))
    blue=cv.morphologyEx(blue,cv.MORPH_CLOSE,np.ones((9,9),np.uint8))
    for contour in cv.findContours(blue,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)[0]:
        x,y,w,h=cv.boundingRect(contour)
        if 16<=w<=108 and 11<=h<=130 and cv.contourArea(contour)>245 and x>2 and x+w<498 and y+h<275:
            yield .75,'cider',x+w/2,y+h/2
    # Paper rims have a warmer interior than the white bench.
    b,g,r=cv.split(desk.astype(np.int16))
    warm=((r-b>20)&(g-b>11)&(r>174)&(g>158)&(r-g<30)).astype(np.uint8)
    warm=cv.morphologyEx(warm,cv.MORPH_OPEN,np.ones((5,5),np.uint8))
    for contour in cv.findContours(warm,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)[0]:
        x,y,w,h=cv.boundingRect(contour)
        if 25<w<119 and 24<h<125 and cv.contourArea(contour)>.46*w*h:
            yield .55,'cup',x+w/2,y+h/2
    # A warm paper rim can merge into the similarly lit desktop.
    circles=cv.HoughCircles(cv.GaussianBlur(gray,(5,5),1),cv.HOUGH_GRADIENT,1.2,55,
                            param1=52,param2=26,minRadius=22,maxRadius=42)
    if circles is not None:
        for x,y,radius in circles[0].astype(int):
            if not (23<x<477 and 23<y<257):
                continue
            area=desk[y-20:y+20,x-20:x+20]
            if np.mean(area<110)>.59 and np.mean(area)<103 and not (140<x<300 and y<35):
                yield .42,'coffee',float(x),float(y)
            elif radius>=28 and np.mean(area[:,:,2].astype(float)-area[:,:,0])>19 and np.mean(area)>165:
                yield .49,'cup',float(x),float(y)
    dark=cv.inRange(gray,24,119)
    dark[:34]=0
    dark=cv.morphologyEx(dark,cv.MORPH_CLOSE,np.ones((7,7),np.uint8))
    for contour in cv.findContours(dark,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE)[0]:
        x,y,w,h=cv.boundingRect(contour)
        if 35<w<185 and 35<h<190 and cv.contourArea(contour)>1900 and y+h<278:
            # Choose the end toward the bench interior when the cap overhangs.
            u=x+w/2 if w<100 else x+w*.26 if x>250 else x+w*.74
            v=y+h/2 if h<105 else y+h*.2
            yield .48,'coffee',u,v


def recognize(frame):
    mask,raw=infer(frame)
    result=rectify(frame,mask)
    if result is None:
        return {'objects':[], 'preview':None}
    matrix,desk=result
    candidates=list(supplementary(desk))
    for score,kind,u,v in raw:
        x,y=cv.perspectiveTransform(np.float32([[[u,v]]]),matrix)[0,0]
        if 0<x<500 and 0<y<280:
            candidates.append((score,kind,float(x),float(y)))
    objects=[]
    for score,kind,x,y in sorted(candidates,reverse=True):
        if kind!='cup' and any(o['kind']==kind for o in objects):
            continue
        if score<1 and kind=='cup' and (y<25 or x<18 or x>480 or y>261):
            continue
        if any(np.hypot(x-o['x'],y-o['y'])< (105 if score<1 and kind==o['kind'] else 77) for o in objects):
            continue
        col=1+sum(x>edge for edge in (105,240,380))
        cell=('A' if y<136 else 'B')+str(col)
        if any(o['cell']==cell for o in objects):
            continue
        objects.append(dict(kind=kind,cell=cell,x=round(x),y=round(y)))
    encoded=cv.imencode('.jpg',desk,[cv.IMWRITE_JPEG_QUALITY,77])[1]
    return {'objects':objects,'preview':base64.b64encode(encoded).decode()}

if __name__=='__main__':
    with redirect_stdout(sys.stderr):
        model(np.zeros((280,500,3),dtype=np.uint8),verbose=False,device='cpu')
    print('READY',flush=True)
    for line in sys.stdin:
        try:
            image=cv.imdecode(np.frombuffer(base64.b64decode(line),dtype=np.uint8),cv.IMREAD_COLOR)
            print(json.dumps(recognize(image)),flush=True)
        except Exception as error:
            print(str(error),file=sys.stderr)
            print('{"error":true}',flush=True)
