# Genera 12 paisajes originales por código (ruido fractal, capas y perspectiva aérea).
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
W,H=1600,1067; out=sys.argv[1]; os.makedirs(out,exist_ok=True)
hx=lambda s: np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
yy,xx=np.mgrid[0:H,0:W].astype(float)
def grad(stops):
    p=[a for a,_ in stops]; c=np.array([hx(b) for _,b in stops]); v=np.linspace(0,1,H)
    return np.repeat(np.stack([np.interp(v,p,c[:,k]) for k in range(3)],1)[:,None],W,1)
def n1(r,f,oct=7,g=.5):
    x=np.linspace(0,1,W); y=np.zeros(W); a=1
    for _ in range(oct):
        k=int(f)+3; v=r.uniform(-1,1,k); t=x*f; i=t.astype(int); u=t-i; u=u*u*(3-2*u); y+=a*(v[i]*(1-u)+v[i+1]*u); a*=g; f*=2
    return y
def n2(r,fx,fy,oct=5):
    z=np.zeros((H,W)); a=1
    for _ in range(oct):
        g=Image.fromarray(r.uniform(-1,1,(int(fy)+3,int(fx)+3)).astype('float32')); z+=a*np.asarray(g.resize((W,H),Image.BICUBIC)); a*=.5; fx*=2; fy*=2
    return z
def sun(im,x,y,r,col,glow=1.,gr=420):
    d=np.hypot(xx-x,yy-y); c=hx(col); g=(np.exp(-d/gr)*glow*.75)[...,None]; im=im+(c-im)*np.clip(g,0,1)
    return im+(np.minimum(c+30,255)-im)*np.clip(r-d+1,0,1)[...,None]
def clouds(im,r,col,amt,y0,y1,fy=9):
    z=n2(r,3,fy); m=np.clip((z-.1)*1.3,0,1)*amt*np.exp(-((yy/H-(y0+y1)/2)/((y1-y0)/2))**2); return im+(hx(col)-im)*m[...,None]
def ridge(im,y,col,haze,depth=260,tex=None,r=None):
    m=np.clip(yy-y[None]+.5,0,1)[...,None]; t=np.clip((yy-y[None])/depth,0,1)[...,None]; c=hx(col)+(hx(haze)-hx(col))*t
    if tex: c=c+(n2(r,24,30,4)*tex)[...,None]
    return im*(1-m)+c*m
def peaks(r,base,amp,f): 
    z=1-np.abs(n1(r,f,8,.5)); return base-amp*(z-.3)
def snow(im,r,y,line,col):
    s=np.clip((line+n1(r,60,4)*28-yy)/16,0,1)*np.clip(yy-y[None],0,1); q=n2(r,16,14,6)+.6*np.sin(xx/60+(yy-y[None])/38); sh=np.clip(.55+q*.9,.12,1); return im+(hx(col)-im)*(s*sh)[...,None]
def trees(im,r,y,col,hmin,hmax,step):
    L=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(L); x=-20.
    while x<W+20:
        h=r.uniform(hmin,hmax); b=y[int(np.clip(x,0,W-1))]+8; w=h*r.uniform(.17,.24)
        for k in range(7):
            t=k/7; yt=b-h+h*t*.93; ww=w*(t+.16); d.polygon([(2*x,2*yt),(2*(x-ww),2*(yt+h*.2)),(2*(x+ww),2*(yt+h*.2))],fill=255)
        d.rectangle([2*x-2,2*(b-h*.1),2*x+2,2*b+20],fill=255); x+=r.uniform(.4,1.4)*step
    m=np.asarray(L.resize((W,H),Image.LANCZOS),float)[...,None]/255; im=im*(1-m)+hx(col)*m
    return ridge(im,y+4,col,col)
def water(im,y0,tint,k=.45,r=None,sx=None,sc=None,dist=1.):
    y0=int(y0); out=im.copy(); n=H-y0; z=n2(r,10,110,4)
    for j in range(n):
        t=j/n; src=int(np.clip(y0-1-j*.93,0,y0-1)); sh=(z[y0+j]*(3+30*t)*dist).astype(int); out[y0+j]=im[src][np.clip(np.arange(W)+sh,0,W-1)]
    kk=(k+.25*np.linspace(0,1,n))[:,None,None]; out[y0:]=out[y0:]*(1-kk)+hx(tint)*kk; out[y0:]+=(z[y0:]*9)[...,None]
    if sx is not None:
        t=np.linspace(0,1,n)[:,None]; g=np.exp(-((xx[y0:]-sx)/(28+170*t))**2)*np.clip(z[y0:]*1.6+.25,0,1)*.85; out[y0:]+=(hx(sc)-out[y0:])*g[...,None]
    return out
def stars(im,r,n,ymax,milky=False):
    s=np.zeros((H,W)); 
    for _ in range(n):
        x,y=r.integers(2,W-2),r.integers(2,int(ymax)); b=r.power(.35)*255; s[y,x]=max(s[y,x],b)
        if b>205: s[y-1:y+2,x-1:x+2]=np.maximum(s[y-1:y+2,x-1:x+2],b*.55)
    if milky:
        d=(yy-(H*.72-xx*.42))/150; z=n2(r,8,8,6); g=np.exp(-d*d)*np.clip(.55+z*.55,0,1.3); im=im+g[...,None]*np.array([70,62,105.])+(np.exp(-(d*2.2)**2)*np.clip(z,0,1))[...,None]*np.array([80,55,50.])
        for _ in range(9000):
            x=r.integers(1,W-1); y=int(H*.72-x*.42+r.normal(0,85)); 
            if 0<y<ymax: s[y,x]=max(s[y,x],r.uniform(30,170))
    return im+s[...,None]*np.array([1,.98,.94])
def dunes(im,r,layers):
    for base,amp,f,lit,dark in layers:
        y=base+amp*n1(r,f,2,.35); im0=im; g=np.gradient(y); sl=np.clip(.5+g*1.6,0,1)
        u=(yy-y[None]); m=np.clip(u+.5,0,1)[...,None]; wob=np.sin((u*.32+xx*.035+n2(r,5,5,3)*7))*4*np.clip(u/90,0,1)
        k=np.clip(sl[None]+u/420-.12,0,1)[...,None]; c=hx(lit)*(1-k)+hx(dark)*k+wob[...,None]; im=im0*(1-m)+c*m
    return im
def save(im,n,r):
    im=im+r.normal(0,2.2,(H,W,1)); v=1-.22*(np.hypot((xx-W/2)/(W/2),(yy-H/2)/(H/2))/1.41)**2.4; I=Image.fromarray(np.clip(im*v[...,None],0,255).astype('uint8'))
    I.save(f'{out}/{n}.webp',quality=84,method=6); I.resize((720,480),Image.LANCZOS).save(f'{out}/{n}-mini.webp',quality=80,method=6)
R=np.random.default_rng
def mont(n,seed,sky,sunp,cols,haze,base=430,cl=None,tr=None):
    r=R(seed); im=grad(sky); 
    if sunp: im=sun(im,*sunp)
    if cl: im=clouds(im,r,*cl)
    for i,c in enumerate(cols): im=ridge(im,peaks(r,base+i*108,190-i*22,2.2+i*.9),c,haze,300)
    if tr: im=trees(im,r,900+30*n1(r,3,4),tr,60,150,17)
    save(im,n,r)
mont('amanecer-en-la-sierra',4,[(0,'2b3f73'),(.3,'c77f95'),(.5,'ffcf9a'),(1,'ffe2b8')],(1060,400,44,'fff0c4',1,360),['b98fa6','8c6c92','5d4d7a','3a345c'],'f3bd9d',430,('ffd9c0',.55,.08,.36),'17182f')
mont('niebla-entre-pinos',11,[(0,'8fb0b4'),(.5,'d5e2dc'),(1,'eef2ea')],(420,260,30,'fffdf0',.7,330),['a9c0bd','7f9f9c','557a78','335856'],'e3ebe4',400,None,'11302f')
r=R(21); im=grad([(0,'2f6db0'),(.55,'a9d3ee'),(1,'dcefF7'.lower())]); im=clouds(im,r,'ffffff',.8,.02,.36,7); y=peaks(r,470,330,2.4); im=ridge(im,y,'56708c','9fb8cb',420,7,r); im=snow(im,r,y,610,'ffffff'); im=ridge(im,730+26*n1(r,4,4),'3f6a57','2d5145',200); im=trees(im,r,770+16*n1(r,4,3),'1d3f38',26,66,9); im=water(im,800,'1f5f7d',.45,r,dist=.25); save(im,'cumbres-nevadas',r)
def costa(n,seed,sky,sx,sy,sc,tint,cols,hor=620,cl=None,islas=True,esp=False):
    r=R(seed); im=grad([(a*hor/H,b) for a,b in sky]+[(1,sky[-1][1])]); im=sun(im,sx,sy,46,sc,1,400)
    if cl: im=clouds(im,r,*cl)
    if islas:
        for i,c in enumerate(cols):
            x=np.linspace(0,1,W); e=np.clip((x-(.62+.12*i))*4,0,1) if i%2==0 else np.clip(((.3-.08*i)-x)*4.5,0,1); im=ridge(im,hor+8-e*(120+60*i)*(1+.3*n1(r,7,6)),c,c)
    im=water(im,hor,tint,.25,r,sx,sc); save(im[:,::-1] if esp else im,n,r)
costa('atardecer-en-la-bahia',31,[(0,'2c2f6b'),(.45,'c4577a'),(.8,'ff9a5c'),(1,'ffd487')],760,540,'ffe9a8','35245a',['6b3f6d','43295a'],cl=('ff8f7a',.8,.1,.42))
costa('calma-azul',37,[(0,'3f8fc4'),(.6,'a4d8ea'),(1,'f3f3e2')],420,250,'fffbe6','0f6f8f',['7fa9b5','4f8291'],cl=('ffffff',.85,.1,.45),hor=700,islas=False)
costa('marea-violeta',44,[(0,'1c1b46'),(.5,'6a4a9c'),(1,'f0a6c0')],1130,470,'ffe3ea','231c52',['4d3b7d','2f2660'],cl=('d58bc8',.7,.08,.45),hor=560,esp=True)
def des(n,seed,sky,s,layers,cl=None,st=0):
    r=R(seed); im=grad(sky)
    if st: im=stars(im,r,st,620)
    im=sun(im,*s)
    if cl: im=clouds(im,r,*cl)
    save(dunes(im,r,layers),n,r)
des('dunas-doradas',52,[(0,'5aa3c9'),(.45,'f0ddb8'),(1,'f7d9a0')],(1180,300,40,'fff7dc',.9,380),[(560,45,2,'eebf85','cf9262'),(670,75,2.4,'eaa85f','a8623c'),(830,95,1.8,'e0913f','7c3d25')])
des('desierto-rojo',58,[(0,'41264f'),(.4,'c8553d'),(.6,'f7a65a'),(1,'f7a65a')],(560,450,60,'ffe1a0',1,360),[(570,40,2.4,'c7643f','8f3d36'),(690,80,2,'b84c2e','652230'),(850,90,2.2,'8e3127','35121f')],('ff9d6b',.6,.08,.4))
des('duna-bajo-la-luna',63,[(0,'070d26'),(.4,'1b2f5c'),(.62,'4a6a96'),(1,'4a6a96')],(1090,250,38,'f3f1e0',.45,240),[(590,45,2,'58749b','33496f'),(700,75,2.3,'46618a','1d2f52'),(850,90,1.9,'304a72','0c1730')],None,900)
r=R(71); im=grad([(0,'050818'),(.5,'131d44'),(.75,'33406e'),(1,'33406e')]); im=stars(im,r,2600,800,True); im=ridge(im,peaks(r,760,170,2.6),'182247','2a3766',260); im=trees(im,r,900+26*n1(r,3,4),'060a18',70,170,19); save(im,'via-lactea',r)
r=R(83); im=grad([(0,'04101f'),(.5,'0b2b3c'),(.7,'145050'),(1,'145050')]); im=stars(im,r,1500,650)
for k,(b,a,c,q) in enumerate([(430,90,'3dffa8',.85),(330,110,'4be0c0',.6),(250,80,'a05cff',.5)]):
    y=b+a*n1(r,3,3); ray=.6+.4*n1(r,70,4)[None]; u=yy-y[None]; g=np.where(u<0,np.exp(u/165),np.exp(-u/16))*np.clip(ray,.1,1.4)*q; im=im+(hx(c)-im)*np.clip(g,0,.92)[...,None]
im=ridge(im,peaks(r,650,150,3),'0d2230','123440',200); im=trees(im,r,745+10*n1(r,4,3),'04101a',24,60,10); im=water(im,765,'06202c',.25,r,dist=.7); save(im,'aurora-sobre-el-lago',r)
r=R(97); im=grad([(0,'0c1230'),(.55,'2a3a78'),(1,'6a6fa8')]); im=stars(im,r,900,560); im=sun(im,800,270,72,'fdf6dc',.6,260); im=clouds(im,r,'8b93c8',.5,.1,.45); 
for i,c in enumerate(['4a5590','323c70','1f2750']): im=ridge(im,peaks(r,560+i*80,150,2.4+i),c,'5b659c',240)
im=water(im,800,'141a3c',.25,r,800,'fdf6dc'); save(im,'luna-llena',r)
fs=[f for f in sorted(os.listdir(out)) if '-mini' in f]; S=Image.new('RGB',(4*400,3*267))
for i,f in enumerate(fs): S.paste(Image.open(f'{out}/{f}').resize((400,267)),(i%4*400,i//4*267))
S.save(sys.argv[2]) if len(sys.argv)>2 else None
