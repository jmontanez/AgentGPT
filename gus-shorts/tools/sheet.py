import sys,glob,re
from PIL import Image
d,out=sys.argv[1],sys.argv[2]
fs=sorted(glob.glob(d+'/s_*.png'),key=lambda f:float(re.search(r's_([\d.]+)\.png',f).group(1)))
n=len(fs);cols=6;rows=(n+cols-1)//cols;w,h=270,480
im=Image.new('RGB',(cols*w,rows*h),'black')
for i,f in enumerate(fs): im.paste(Image.open(f).resize((w,h)),((i%cols)*w,(i//cols)*h))
im.save(out)
