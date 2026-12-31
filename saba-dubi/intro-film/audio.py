# Original score + sound effects, synthesised from scratch
import numpy as np, wave
SR=44100; D=78.6; N=int(SR*D); mus=np.zeros((N,2)); fx=np.zeros((N,2)); rng=np.random.default_rng(3)
S=[0,11.4,19.4,30,38.4,43.8,49.8,55.6,64.6,72,78.6]
f=lambda m:440*2**((m-69)/12)
def add(b,t,x,g=1,pan=0):
    i=int(t*SR); 
    if i>=N or i<0: return
    x=x[:N-i]*g; b[i:i+len(x),0]+=x*(1-max(0,pan)); b[i:i+len(x),1]+=x*(1+min(0,pan))
T=lambda d:np.arange(int(d*SR))/SR
def pluck(m,d=.9,br=1.):
    t=T(d); x=sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-t*(3.5+k*2.2))/k**1.3*(br if k>1 else 1) for k in range(1,7)); return x*np.minimum(1,t/.004)
def bell(m,d=1.6):
    t=T(d); return sum(a*np.sin(2*np.pi*f(m)*r*t)*np.exp(-t*q) for r,a,q in[(1,1,2.5),(2.76,.4,5),(5.4,.2,9)])*np.minimum(1,t/.003)
def pad(ms,d):
    t=T(d); e=np.minimum(1,t/.7)*np.minimum(1,(d-t)/.7); return sum(np.sin(2*np.pi*f(m)*t+.6*np.sin(2*np.pi*4.5*t)*.15)+.35*np.sin(2*np.pi*f(m)*2.003*t) for m in ms)*e/len(ms)
def bass(m,d=.45):
    t=T(d); return (np.sin(2*np.pi*f(m)*t)+.3*np.sin(4*np.pi*f(m)*t))*np.exp(-t*4)*np.minimum(1,t/.006)
def nz(d): return rng.standard_normal(int(d*SR))
def lp(x,a): # one pole via fft
    X=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(w/a)**2),len(x))
kick=lambda:np.sin(2*np.pi*(48*T(.22)+60*(1-np.exp(-T(.22)*30))/30))*np.exp(-T(.22)*16)
shk=lambda:(lambda x:x-lp(x,6000))(nz(.07))*np.exp(-T(.07)*60)
def thud(p=1): t=T(.16); return (np.sin(2*np.pi*150*p*t)*np.exp(-t*32)+.35*lp(nz(.16),1800)*np.exp(-t*50))
def whoosh(d,lo=400,hi=2500):
    x=nz(d);t=T(d);e=np.sin(np.pi*t/d)**2; return (lp(x,hi)*t/d+lp(x,lo)*(1-t/d))*e
def coin(b,t):
    add(b,t,bell(88,.5),.3); add(b,t+.09,bell(93,1.1),.36)
def tune(t0,t1,bpm,chords,mel,drums=1,g=1,inst=pluck,tr=0):
    q=60/bpm/2; n=int((t1-t0)/q+1e-6)
    for i in range(n):
        t=t0+i*q; c=chords[(i//8)%len(chords)]; m=mel[i%len(mel)]
        if m is not None: add(mus,t,inst(m+tr),.27*g,.15)
        if i%2==0: add(mus,t,bass(c[0]-24+tr+(7 if i%4==2 else 0)),.38*g)
        if i%2==1:
            for k in c: add(mus,t,pluck(k+tr,.35,.6),.07*g,-.35)
        if drums:
            if i%4==0: add(mus,t,kick(),.5*g)
            if i%2==1: add(mus,t,shk(),.10*g,.3)
_=None
C,F,Gc,Am,Dm=[60,64,67],[65,69,72],[67,71,74],[57,60,64],[62,65,69]

def brass(m,d):
    t=T(d); a=np.minimum(1,t/.045); e=a*np.exp(-t*.35)*np.minimum(1,(d-t)/.14); vib=.012*np.sin(2*np.pi*5.2*t)*np.minimum(1,t/.5)
    return sum(np.sin(2*np.pi*f(m)*k*t+vib*k)*(1/k)*np.minimum(1,t/(.03*k)) *np.exp(-t*.12*k) for k in range(1,10))*e
def timp(m=36): t=T(1.1); return np.sin(2*np.pi*f(m)*t*(1+.02*np.exp(-t*20)))*np.exp(-t*4.5)+.2*lp(nz(1.1),700)*np.exp(-t*30)
def fanfare(b,t0,g=1):
    seq=[(0,.52,[60,64,67,72]),(.55,.52,[60,64,67,72]),(1.1,1.25,[60,67,72,79]),(2.4,.52,[65,69,72,77]),(2.95,.52,[67,71,74,79]),(3.5,2.3,[60,67,72,76,84])]
    for t,d,ch in seq:
        for i,m in enumerate(ch): add(b,t0+t,brass(m,d),g*(.17 if i==len(ch)-1 else .085),(i-1.5)/4)
        add(b,t0+t,timp(43 if t in(.55,2.95) else 36),.55*g)
    for t,ms in((1.15,[84,88,91,96]),(3.55,[84,86,88,91,93,96,98,100,103])):
        for i,m in enumerate(ms): add(b,t0+t+i*.085,bell(m,1.6),.10*g,(i%3-1)*.6)
    c=nz(2.2); add(b,t0+3.5,(c-lp(c,5000))*np.exp(-T(2.2)*2),.10*g)

# 1 waking, lonely
add(mus,0,pad([45,52,57,60],6.5),.16); add(mus,5.6,pad([41,53,57,60],6.3),.16)
for t,m in[(1,76),(1.8,72),(2.6,69),(5,72),(5.8,71),(6.6,69),(7.8,64),(8.6,67),(9.6,69)]: add(mus,t,pluck(m,1.8),.2)
w=lp(nz(11.6),500); add(fx,0,w*np.linspace(.5,1,len(w))*(1+.5*np.sin(T(11.6)*1.1)),.5)
add(fx,3.3,whoosh(.8),.9); add(fx,4.17,thud(.8),.7)
# 2 building
m1=[72,76,79,76,77,76,74,_,72,74,76,79,76,74,72,_]
tune(11.8,16,116,[C,F,Gc,C],m1)
for i in range(9): add(fx,S[1]+1.33+i*.4,thud(1+.05*i),.8,(i-4)/12)
for t,m in[(16.6,67),(17,66),(17.4,65),(17.8,64)]: add(mus,t,pluck(m,1.1),.3)
# 3 stranger: sneaky then warm
tune(19.6,23,96,[Am,Dm],[69,_,72,71,69,_,64,_,65,_,69,68,69,_,_,_],0,.9)
tune(23,29.8,104,[F,C,Gc,C],[77,76,74,72,76,_,72,_,74,76,77,74,72,_,_,_],0,1)
for i in range(6): add(fx,19.7+i*.45,thud(.6),.22)
coin(fx,S[3-1]+7.05); 
# 4 flashback: music box + ticking
mb=[76,_,79,_,84,83,79,_,77,_,81,_,79,_,76,_]
for i in range(24):
    m=mb[i%16]; 
    if m: add(mus,30.3+i*.32,bell(m,1.4),.13,.2)
add(mus,30,pad([48,55,60,64],4.4),.15); add(mus,34,pad([53,57,60,65],4.6),.17)
for i in range(16): 
    t=T(.03); add(fx,30.4+i*.5,np.sin(2*np.pi*(2100 if i%2 else 1700)*t)*np.exp(-t*160),.3)
t=T(1.6); add(fx,36.9,np.sin(2*np.pi*(200*t+400*t**3/3))*(t/1.6)**2,.12)
# 5 tunnel
add(fx,38.2,whoosh(3),1.0); add(fx,40.6,whoosh(3.3),1.0)
fr=[62,63,66,67,69,70,72,74]
for i in range(42): add(mus,38.6+i*.12,pluck(fr[::-1][i%8]+(12 if (i//8)%2 else 0),.5),.15,np.sin(i*.7)*.7)
for i in range(11): add(mus,38.5+i*.48,kick(),.55)
add(mus,38.4,pad([38,50,57,62],5.4),.2)
# 6 Egypt / 7 sukkah
Ds,Eb,Gm=[62,66,69],[63,67,70],[55,58,62]
tune(43.9,49.7,112,[Ds,Eb,Ds,Gm],[74,75,78,79,78,75,74,_,78,79,81,79,78,75,74,_],1,.95)
tune(49.9,55.5,112,[Gm,Ds,Gm,Ds],[79,78,79,82,81,79,78,_,79,_,82,81,79,78,79,_],1,.95)
coin(fx,43.8+3.3); coin(fx,49.8+2.7)
# 8 big build
m2=[79,81,84,81,79,76,72,74,76,79,76,74,72,74,76,_,77,81,84,81,79,76,79,_,74,76,77,79,81,83,84,_]
tune(55.8,64.4,132,[C,F,C,Gc,F,C,Gc,C],m2,1,1.05)
for i in range(30): add(fx,56.5+i*.118,thud(1+.02*i),.42,rng.uniform(-.4,.4))
for i in range(32): add(fx,60.2+i*.105,thud(1.1+.02*i),.38,rng.uniform(-.2,.6))
# 9 gate
add(mus,64.6,pad([45,57,60,64],4),.2)
for i,m in enumerate([69,72,76,81]): add(mus,65+i*.4,bell(m,1.4),.16)
fanfare(mus,67.95,1.1)
add(fx,68,whoosh(2),.8); add(fx,71,whoosh(1.2),.7)
# 10 title
tune(73.6,76.4,120,[C,F,Gc],[84,_,79,81,83,84,_,79,77,_,76,74],1,1)
for m in(36,48,60,64,67,72,84): add(mus,76.6,pluck(m,2.4),.2); 
add(mus,76.6,bell(84,2),.2)
# light room echo on music
for d,g in((.11,.18),(.19,.12),(.31,.07)):
    k=int(d*SR); mus[k:]+=mus[:-k][:,::-1]*g
x=mus*.8+fx*.75; x=np.tanh(x/np.percentile(np.abs(x),99.7)*.75); x[-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))[:,None]; x*=.85/np.abs(x).max()
w=wave.open('score.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
for a,b in zip(S,S[1:]): print(a,round(20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())),1))
