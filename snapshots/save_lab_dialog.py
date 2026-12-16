from PIL import Image
strip=Image.new('RGB',(576,896),'#142018')
for i,name in enumerate(['base','orientation','where']):
    im=Image.open('snapshots/lab-dialog-'+name+'-raw.png').convert('RGBA')
    bg=Image.new('RGBA',im.size,'black');bg.alpha_composite(im)
    rgb=bg.convert('RGB');rgb.save('snapshots/lab-dialog-'+name+'.png');strip.paste(rgb,(0,i*304))
strip.save('snapshots/lab-dialog-three-views.png')
