from PIL import Image
strip=Image.new('RGB',(576,896),'#142018')
for i,name in enumerate(['find','do','check']):
    im=Image.open('snapshots/lofi-'+name+'-raw.png').convert('RGBA')
    bg=Image.new('RGBA',im.size,'black');bg.alpha_composite(im)
    rgb=bg.convert('RGB');rgb.save('snapshots/lofi-'+name+'.png');strip.paste(rgb,(0,i*304))
strip.save('snapshots/lofi-three-steps.png')
