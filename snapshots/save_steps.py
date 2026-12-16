from PIL import Image
images=[]
for name in ['find','do','check']:
    path='snapshots/place-'+name+('' if name=='find' else '-raw')+'.png'
    im=Image.open(path).convert('RGBA')
    bg=Image.new('RGBA',im.size,'black')
    bg.alpha_composite(im)
    rgb=bg.convert('RGB')
    rgb.save('snapshots/place-'+name+'.png')
    images.append(rgb)
strip=Image.new('RGB',(576,896),'#18231a')
for i,im in enumerate(images):
    strip.paste(im,(0,i*304))
strip.save('snapshots/place-three-steps.png')
