from pathlib import Path
p=Path('main.js');s=p.read_text(encoding='utf-8-sig');start=s.index('const tools=');end=s.index('let index=');s=s[:start]+'''const tools=[
{name:'A · 전자 피펫',desc:'액체를 정량으로 옮기는 도구\\n참고 화면: Picus 2 Pipette',x:10,y:58},
{name:'B · 웰 플레이트',desc:'여러 작은 홈에 시료를 담는 판\\n격자 형태로 시료를 구분',x:25,y:52},
{name:'C · 팁 랙',desc:'피펫 팁을 정렬해 보관하는 랙\\n사진 속 격자형 보관함',x:12,y:43},
{name:'D · 수동 피펫',desc:'버튼으로 조작하는 피펫\\n가늘고 긴 팁으로 액체 이동',x:24,y:70},
{name:'E · 원형 팬 장비',desc:'하단의 화면과 원형 팬 장비\\n정확한 장비명은 확인 필요',x:19,y:85}];
''' + s[end:];start=s.index('if(i===0)');end=s.index('return Array.from',start);s=s[:start]+'''if(i===0){ctx.save();ctx.translate(120,72);ctx.rotate(.65);ctx.strokeRect(-17,-53,34,68);ctx.strokeRect(-11,-45,22,19);line(-8,-17,8,-17);ellipse(0,-8,5,5);line(-12,15,-8,48,-3,60,3,60,8,48,12,15);line(0,60,0,69);ctx.restore()}
if(i===1){line(33,37,192,37,209,54,209,116,49,116,33,99,33,37);line(33,37,49,54,209,54);line(49,54,49,116);for(let y=65;y<109;y+=12)for(let x=62;x<202;x+=12)ellipse(x,y,3,3)}
if(i===2){ctx.strokeRect(45,64,150,62);line(45,64,62,46,211,46,195,64);line(195,64,211,46,211,108,195,126);for(let y=73;y<116;y+=12)for(let x=57;x<188;x+=14)ellipse(x,y,3,3);line(62,46,62,14,211,14,211,46);line(70,22,202,22,202,39,70,39,70,22)}
if(i===3){ctx.save();ctx.translate(120,70);ctx.rotate(1.0);ctx.strokeRect(-9,-56,18,10);line(-4,-46,-4,-35,-13,-35,-16,-20,-12,18,-7,27,-5,52,-2,62,2,62,5,52,7,27,12,18,16,-20,13,-35,4,-35,4,-46);ctx.strokeRect(-7,-20,14,13);line(-2,62,-2,69);ctx.restore()}
if(i===4){line(68,15,168,15,184,126,51,126,68,15);ctx.strokeRect(83,25,70,23);line(90,34,119,34);ellipse(119,86,41,30);ellipse(119,86,34,24);ellipse(168,53,4,4);line(56,130,179,130)}
''' + s[end:];s=s.replace('사진 기반 외형 스케치\\n이름·용도 확인 전','참고 이미지 기반 스케치');s=s.replace('사진의 외형을 단순화한 스케치입니다. 정확한 장비명·용도는 확인 전입니다.','새 참고 이미지의 도구를 단순화한 스케치입니다. 일부 명칭은 외형에 따른 분류입니다.');p.write_text(s,encoding='utf-8');p=Path('index.html');s=p.read_text(encoding='utf-8-sig').replace('/workbench.png','/reference.png').replace('사진에서 위치 선택 → 글래스에서 도구 카드 확인','참고 이미지에서 선택 → 글래스에서 외형과 용도 확인');p.write_text(s,encoding='utf-8')
