from pathlib import Path
p=Path('main.js');s=p.read_text(encoding='utf-8-sig');s=s.replace('写真','사진').replace('사진 속 용기와 빈 테두리를 찾으세요.','용기 A와 놓을 자리 B를 찾으세요.').replace('화살표를 따라 용기를 테두리 안에 놓으세요.','용기 A를 자리 B 안에 놓으세요.').replace('용기 전체가 테두리 안에 있으면 완료.','용기가 자리 안에 놓였는지 확인하세요.')
a=s.index('function arrow(');b=s.index('function title(',a);s=s[:a]+'''function arrow(x1,y1,x2,y2){ctx.strokeStyle='white';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.beginPath();ctx.moveTo(x2-12,y2-9);ctx.lineTo(x2,y2);ctx.lineTo(x2-12,y2+9);ctx.stroke()}
function vessel(x,y,color='white'){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-22,21,7,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(x-21,y-22);ctx.lineTo(x-21,y+23);ctx.quadraticCurveTo(x,y+34,x+21,y+23);ctx.lineTo(x+21,y-22);ctx.stroke()}
function target(){ctx.strokeStyle=index===2?'#999':'white';ctx.lineWidth=2;ctx.setLineDash(index===2?[]:[5,5]);ctx.strokeRect(352,25,103,91);ctx.setLineDash([])}
function draw(){ctx.fillStyle='black';ctx.fillRect(0,0,560,144);ctx.lineCap='round';ctx.lineJoin='round';
// Muted work-surface edge supplies orientation without filling the view.
ctx.strokeStyle='#555';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(55,125);ctx.lineTo(490,125);ctx.stroke();target();
ctx.font='14px sans-serif';ctx.fillStyle='#aaa';ctx.fillText('A',148,18);ctx.fillText('B',398,18);
if(index===0){vessel(153,70);ctx.strokeStyle='#999';ctx.lineWidth=2;for(const [x,y,dx,dy] of [[116,30,1,1],[190,30,-1,1],[116,112,1,-1],[190,112,-1,-1]]){ctx.beginPath();ctx.moveTo(x+dx*9,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy*9);ctx.stroke()}}
if(index===1){vessel(153,70,'#999');arrow(208,72,323,72);ctx.setLineDash([3,5]);vessel(403,70,'#888');ctx.setLineDash([])}
if(index===2){vessel(403,70);ctx.strokeStyle='white';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(480,72);ctx.lineTo(489,82);ctx.lineTo(508,58);ctx.stroke()}
const chunks=[];for(let n=0;n<2;n++){const c=document.createElement('canvas');c.width=280;c.height=144;c.getContext('2d').drawImage(scene,n*280,0,280,144,0,0,280,144);chunks.push(Array.from(Uint8Array.from(atob(c.toDataURL('image/png').split(',')[1]),x=>x.charCodeAt(0))))}return chunks;}
''' +s[b:];p.write_text(s,encoding='utf-8');p=Path('index.html');s=p.read_text(encoding='utf-8-sig').replace('용기 놓기 · 시각 안내','용기 놓기 · Lo-fi 안내').replace('첨부 사진을 사용하는 배치 안내 예시입니다. 목적지 테두리와 완료 모습은 데모용 도식이며, 실제 배치 여부를 감지하지 않습니다.','용기·목적지·이동 방향만 남긴 Lo-fi 안내입니다. 위치는 상대 배치 예시이며, 실제 공간에 고정되거나 작업 완료를 자동 감지하지 않습니다.');p.write_text(s,encoding='utf-8')
