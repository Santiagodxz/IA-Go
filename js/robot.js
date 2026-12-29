// Go, el copiloto, modelado en 3D: un sombreador que lo esculpe con funciones de distancia.
// uAnimo = pesos de feliz, piensa, ups y celebra. uPose = mirada horizontal, mirada vertical, giro y párpados.
export const ROBOT = `#version 300 es
precision highp float;
out vec4 salida;
uniform vec2 uTam;
uniform float uT;
uniform vec4 uAnimo;
uniform vec4 uPose;
uniform vec2 uCuadro;   // alto visible y altura del centro
#define Z min(int(uTam.x),0)
#define PI 3.14159265

mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float capsula(vec3 p, vec3 a, vec3 b, float r){ vec3 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float caja(vec3 p, vec3 m, float r){ vec3 q=abs(p)-m; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rect(vec2 p, vec2 m, float r){ vec2 q=abs(p)-m+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float cono(vec3 p, float r1, float r2, float h){
  float b=(r1-r2)/h, a=sqrt(1.-b*b); vec2 q=vec2(length(p.xz),p.y); float k=dot(q,vec2(-b,a));
  return k<0. ? length(q)-r1 : k>a*h ? length(q-vec2(0.,h))-r2 : dot(q,vec2(a,b))-r1;
}
float disco(vec3 p, float r, float h, float s){ vec2 d=vec2(length(p.xy)-r, abs(p.z)-h); return min(max(d.x,d.y),0.)+length(max(d,0.))-s; }
float hexa(vec2 p, float r){ p=abs(p); return max(p.x*.866025+p.y*.5,p.y)-r; }

// ---------- pose (se calcula una vez por píxel) ----------
#define CAB vec3(0.,.4,0.)
mat3 gCab;
vec3 gMI, gMD;            // manos
float gAI, gAD;           // giro de cada mano
vec2 gAnt;                // inclinación de la antena
void posar(){
  float f=uAnimo.x, k=uAnimo.y, u=uAnimo.z, c=uAnimo.w, n=max(0.,1.-f-k-u-c);
  float ola=sin(uT*5.2), brinco=sin(uT*7.);
  vec3 reposo=vec3(.575,-.70+.012*sin(uT*1.7),.13);
  gMD=reposo*n+vec3(1.0+.035*ola,-.02,.26)*f+vec3(.285,-.17+.01*sin(uT*2.),.66)*k+vec3(.155,-.43+.012*brinco,.46)*u+vec3(1.0,.17+.05*brinco,.22)*c;
  gMI=reposo*(n+f)+vec3(.2,-.52,.42)*k+vec3(.155,-.43+.012*brinco,.46)*u+vec3(1.0,.17-.05*brinco,.22)*c;
  gMI.x=-gMI.x;
  gAD=2.75*n+(-.12+.34*ola)*f+.5*k+.42*u+(-.3+.22*brinco)*c;
  gAI=2.75*(n+f)+1.25*k+.42*u+(-.3-.22*brinco)*c;
  float gx=uPose.x*.62+.1*f*sin(uT*1.3)-.22*k, gy=uPose.y*.42-.1*k+.13*u-.07*c;
  float gz=.055*sin(uT*1.1)*(n+f)+.07*f-.13*k+.1*u+.07*brinco*c*.5;
  mat3 A=mat3(cos(gz),-sin(gz),0., sin(gz),cos(gz),0., 0.,0.,1.);
  mat3 B=mat3(1.,0.,0., 0.,cos(gy),-sin(gy), 0.,sin(gy),cos(gy));
  mat3 C=mat3(cos(gx),0.,sin(gx), 0.,1.,0., -sin(gx),0.,cos(gx));
  gCab=A*B*C;
  gAnt=vec2(.35*sin(uT*2.1)+1.4*brinco*c*.4-uPose.x*.5, -.25+.2*sin(uT*1.6));
}

// ---------- modelo: distancia y material ----------
// 1 casco negro · 2 grafito (torso y manos) · 3 goma · 4 cristal · 6 núcleo · 7 antena · 8 tubo de luz · 9 metal · 10 oreja
vec3 neon(){ return mix(vec3(.01,.6,1.),vec3(1.,.3,.02),uAnimo.z); }   // cian; naranja cuando algo sale mal
vec2 une(vec2 a, vec2 b){ return a.x<b.x?a:b; }
float forma(vec3 q){ q.x*=1.+.1*q.y; return caja(q,vec3(.33,.165,.15),.4); }
float visor(vec2 p){ return rect(p-vec2(0.,-.03),vec2(.55,.365),.29); }
vec2 cabeza(vec3 p){
  vec3 q=gCab*(p-CAB); float lejos=length(q-vec3(0.,.08,0.))-1.02; if(lejos>.2) return vec2(lejos,1.);
  float d=forma(q), v=visor(q.xy), hueco=max(v,-q.z);
  float surco=smoothstep(.016,0.,abs(abs(q.x)-.17))*smoothstep(.05,.1,max(v,-q.z*2.));
  vec2 r=vec2(max(d+surco*.012,-hueco)*.95,1.);
  r=une(r,vec2(max(d+.05,-q.z),4.));
  r=une(r,vec2(max(length(vec2(v,d+.004))-.038,-q.z),8.));
  vec3 e=vec3(q.z,q.y+.02,abs(q.x)-.755);
  r=une(r,vec2(disco(e,.2,.055,.04),10.));
  r=une(r,vec2(disco(e+vec3(0.,0.,.075),.235,.02,.02),9.));
  vec3 a=q-vec3(0.,.545,0.), bola=a-vec3(gAnt.x*.12,.31,gAnt.y*.12); float s=max(a.y,0.); a.xz-=gAnt*s*s*1.25;
  r=une(r,vec2(capsula(a,vec3(0.),vec3(0.,.25,0.),.021)*.85,9.));
  r=une(r,vec2(smin(length(a*vec3(1.,1.7,1.)-vec3(0.,.02,0.))-.1,capsula(a,vec3(0.),vec3(0.,.08,0.),.035),.05)*.6,9.));
  r=une(r,vec2(length(bola)-.082,7.));
  return r;
}
vec2 mano(vec3 p, vec3 m, float ang, float lado){
  vec3 q=p-m; float lejos=length(q)-.27; if(lejos>.12) return vec2(lejos,2.);
  q.x*=lado; q.xy=rot(-ang)*q.xy;
  float d=length(q*vec3(1.,1.,1.25))-.118;
  for(int i=0;i<3;i++){ float k=float(i)-1.; d=smin(d,capsula(q,vec3(k*.055,.05,0.),vec3(k*.088,.175-abs(k)*.022,.02),.044),.035); }
  d=smin(d,capsula(q,vec3(-.05,-.01,.02),vec3(-.145,.07,.05),.042),.04);
  vec2 r=vec2(d*.9,2.);
  vec3 c=q-vec3(0.,-.115,0.); return une(r,vec2(disco(c.xzy,.07,.012,.022),8.));
}
float manga(vec3 p, vec3 m, float ang, float lado){
  vec3 h=vec3(lado*.27,-.4,0.), w=vec2(rot(ang)*vec2(0.,-.13)).xyy; w=vec3(w.x*lado,w.y,0.); vec3 f=m+w;
  vec3 c=mix(h,f,.5)+vec3(lado*.09,-.1,.02);
  return smin(capsula(p,h,c,.052),capsula(p,c,f,.05),.05);
}
vec2 cuerpo(vec3 p){
  if(p.y>.24) return vec2(p.y-.1,3.);   // todo el cuerpo queda por debajo
  vec2 r; vec3 q=p-vec3(0.,-.87,0.);
  float d=cono(q,.205,.335,.43);
  float surco=smoothstep(.014,0.,abs(q.y+.015))+smoothstep(.012,0.,abs(abs(atan(q.x,q.z))-2.)*.3)*step(0.,q.y);
  r=vec2(d+min(surco,1.)*.01,q.y<-.015?1.:2.);
  float hx=hexa(p.xy-vec2(0.,-.55),.105), f=-q.z;
  r=une(r,vec2(max(max(hx,abs(d-.02)-.03),f),6.));
  r=une(r,vec2(max(length(vec2(hx-.022,d-.012))-.02,f),8.));
  vec3 t=p-vec3(0.,-1.1,0.); r=une(r,vec2((disco(t.xzy,.118-t.y*.35,.045,.02))*.85,9.));
  r=une(r,vec2(length(vec3(abs(p.x)-.29,p.y+.4,p.z))-.085,3.));
  // cuello de goma
  vec3 b=p-vec3(0.,-.2,0.); r=une(r,vec2(disco(b.xzy,.235,.035,.026),3.));
  return r;
}
vec2 mapa(vec3 p){
  vec2 r=une(cabeza(p),cuerpo(p));
  r=une(r,une(mano(p,gMD,gAD,1.),mano(p,gMI,gAI,-1.)));
  return une(r,vec2(min(manga(p,gMD,gAD,1.),manga(p,gMI,gAI,-1.)),3.));
}
vec3 normal(vec3 p, float e){
  vec3 n=vec3(0.); for(int i=Z;i<4;i++){ vec3 k=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=k*mapa(p+k*e).x; } return normalize(n);
}

// ---------- cara: pantalla LED ----------
float arco(vec2 p, float ra, float rb, float ap){ p.x=abs(p.x); vec2 s=vec2(sin(ap),cos(ap)); return (s.y*p.x>s.x*p.y?length(p-s*ra):abs(length(p)-ra))-rb; }
float estrella(vec2 p, float r){
  const vec2 a=vec2(.809016994,-.587785252), b=vec2(-a.x,a.y); p.x=abs(p.x); p-=2.*max(dot(a,p),0.)*a; p-=2.*max(dot(b,p),0.)*b; p.x=abs(p.x); p.y-=r;
  vec2 c=.52*vec2(-a.y,a.x)-vec2(0.,1.); float h=clamp(dot(p,c)/dot(c,c),0.,r); return length(p-c*h)*sign(p.y*c.x-p.x*c.y);
}
vec3 cara(vec2 u){
  float f=uAnimo.x, k=uAnimo.y, w=uAnimo.z, c=uAnimo.w, n=max(0.,1.-f-k-w-c), lado=u.x<0.?-1.:1.;
  vec2 g=vec2(uPose.x*.05,-uPose.y*.04)+vec2(.045,.055)*k;
  vec2 p=u-vec2(lado*.225,.045)-g; vec2 b=p; b.y/=max(uPose.w,.1);
  float ojo=rect(b,vec2(.088,.138),.088), dn=ojo*max(uPose.w,.35);
  float df=arco(p-vec2(0.,-.055),.105,.037,1.25);
  float dk=lado>0.?max(ojo,p.y-.045):ojo;
  float dw=max(rect(p,vec2(.102,.135),.1),dot(p-vec2(0.,.062),normalize(vec2(lado*.55,1.))));
  float dc=estrella(rot(.12*sin(uT*4.))*p,.158+.012*sin(uT*8.))-.014;
  float d=dn*n+df*f+dk*k+dw*w+dc*c;
  // brillo dentro del ojo
  float chispa=smoothstep(.034,.018,length(p-vec2(-.028,.062)))*(n+k+w*.0);
  vec2 m=u-vec2(0.,-.175)-g*.7;
  float bn=arco(vec2(m.x,-m.y+.055),.075,.02,.85);
  float bf=max(length(m-vec2(0.,.045))-.098,m.y-.045)-.012;
  float bk=arco(vec2(m.x-.03,-m.y+.02),.05,.018,.5);
  float bw=arco(vec2(m.x,m.y+.055),.06,.02,.8);
  float bc=max(length(m-vec2(0.,.055))-.125,m.y-.055)-.012;
  float boca=bn*n+bf*f+bk*k+bw*w+bc*c;
  float lengua=smoothstep(.02,-.01,length((m-vec2(0.,-.045))*vec2(1.,1.35))-.055)*(f+c);
  vec3 cian=mix(vec3(.05,.72,1.),vec3(1.,.4,.08),w); float s=1.07*uCuadro.x/uTam.y;
  float todo=min(d,boca);
  vec3 col=mix(cian*1.35,vec3(.85,1.,1.)*1.45,smoothstep(.0,-.075,d)*.55)*smoothstep(s,-s,todo);
  col=mix(col,vec3(.03,.36,.62),lengua*smoothstep(s,-s,boca));
  col=mix(col,vec3(1.7),chispa*smoothstep(s,-s,d));
  col+=cian*exp(-max(todo,0.)*(19.+9.*w))*(.13-.03*w);
  float ch=length((vec2(abs(u.x),u.y)-vec2(.405,-.085))*vec2(1.,1.5)); col+=vec3(.08,.5,.85)*smoothstep(.095,.02,ch)*(f+c)*.5;
  return col*(1.-.13*smoothstep(380.,620.,uTam.y)*(.5+.5*sin(u.y*190.)));
}

// ---------- entorno de estudio que se refleja en las superficies ----------
vec3 estudio(vec3 r){
  vec3 c=mix(vec3(.004,.02,.03),vec3(.03,.13,.19),smoothstep(-.4,1.,r.y));
  vec3 D=normalize(vec3(-.5,.74,.5)), X=normalize(cross(vec3(0.,1.,0.),D)), Y=cross(D,X); float w=dot(r,D);
  if(w>.1){ vec2 v=vec2(dot(r,X),dot(r,Y))/w; c+=vec3(.86,.97,1.)*7.5*smoothstep(.05,-.04,rect(v,vec2(.46,.27),.12))*(1.-.75*smoothstep(.025,.0,abs(v.x+.08))); }
  c+=vec3(.25,.85,1.)*2.2*smoothstep(.72,.95,r.x)*smoothstep(-.55,.1,r.y);
  c+=vec3(.08,.55,.8)*1.5*smoothstep(-.4,-.95,r.y);
  return c;
}
float ggx(vec3 n, vec3 h, float a){ float d=max(dot(n,h),0.); a*=a; float k=d*d*(a*a-1.)+1.; return a*a/(PI*k*k); }

vec4 fuego(vec2 u){
  u.y+=1.13; float y=-u.y; if(y<-.03||y>.4) return vec4(0.);
  float l=.33+.03*sin(uT*21.)+.025*sin(uT*33.+1.)+.05*uAnimo.w, s=y/l, x=u.x+.02*s*sin(y*26.-uT*17.);
  float ancho=.115*pow(max(1.-s,0.),.75)*(1.+.35*sin(min(s,1.)*3.1)), d=abs(x)/max(ancho,.001);
  float a=smoothstep(1.,.35,d)*smoothstep(1.,.55,s), nucleo=smoothstep(.62,.12,d)*smoothstep(.72,.2,s);
  vec3 c=mix(vec3(.02,.34,1.),vec3(.16,.82,1.),smoothstep(1.,.2,s)); c=mix(c,vec3(.93,1.,1.),nucleo);
  float halo=exp(-length(vec2(u.x*1.5,(y-.1)*.9))*9.)*.45*smoothstep(-.03,.08,y)*smoothstep(.4,.26,y);
  a=max(a,halo); return vec4(c*a,a);
}

void main(){
  posar();
  vec2 uv=(gl_FragCoord.xy-.5*uTam)/uTam.y; float px=uCuadro.x/uTam.y;
  vec3 ro=vec3(0.,uCuadro.y,8.), rd=normalize(vec3(uv*uCuadro.x/8.,-1.)); vec2 plano=ro.xy+rd.xy/-rd.z*ro.z;
  // giro completo, vaivén y leve vista desde arriba
  float g=uPose.z-uPose.x*.2, inc=.06; mat2 G=rot(g), I=rot(inc);
  vec3 L=normalize(vec3(-.55,.85,.75)), B=normalize(vec3(.85,.25,-.45));
  ro.yz=I*ro.yz; rd.yz=I*rd.yz; ro.xz=G*ro.xz; rd.xz=G*rd.xz;
  mat3 M=mat3(1.); vec3 Lm=L, Bm=B; Lm.xz=G*Lm.xz; Bm.xz=G*Bm.xz;
  vec4 fg=fuego(plano), sal=vec4(0.);
  float t=6.6, tc=t, cerca=1e3; bool toca=false; vec2 h=vec2(0.);
  float caj=max(abs(plano.x)-1.34,abs(plano.y)-1.5);
  if(caj<0.) for(int i=Z;i<64;i++){
    h=mapa(ro+rd*t); float c=h.x/px; if(c<cerca){ cerca=c; tc=t; }
    if(h.x<.0012){ toca=true; break; } t+=h.x*.92; if(t>9.6) break;
  }
  float cubre=toca?1.:clamp(1.-cerca,0.,1.);
  if(cubre>.01){
    if(!toca) t=tc;
    vec3 p=ro+rd*t, n=normal(p,max(.0016,px*.6)), v=-rd, r=reflect(rd,n); h=mapa(p); float id=h.y;
    float ao=0., esc=1.; for(int i=Z;i<4;i++){ float e=.025+.085*float(i); ao+=(e-mapa(p+n*e).x)*esc; esc*=.72; } ao=clamp(1.-1.55*ao,0.,1.);
    float so=1., s=.05; for(int i=Z;i<14;i++){ float d=mapa(p+n*.012+Lm*s).x; so=min(so,.5+9.*d/s*.5); s+=clamp(d,.03,.16); if(so<.02||s>1.5) break; } so=smoothstep(0.,1.,clamp(so,0.,1.));
    vec3 alb=vec3(.8), luz=vec3(0.); float ru=.3, co=1., me=0.;
    vec3 q=gCab*(p-CAB);
    vec3 tono=neon();
    if(id<1.5){ alb=vec3(.004,.006,.008); ru=.16;
      if(p.y>-.2) luz=mix(tono,vec3(1.),.2)*1.5*smoothstep(.013,.005,abs(abs(q.x)-.17))*smoothstep(.055,.1,max(visor(q.xy),-q.z*2.)); }   // costuras del casco
    else if(id<2.5){ alb=vec3(.011,.015,.018); ru=.24; vec3 k=p-vec3(0.,-.87,0.);
      if(abs(p.x)<.36&&p.z<.4&&k.y>0.&&length(p.xz)<.37){ float an=abs(atan(k.x,k.z)), tira=max(abs(an-1.02)-.045,abs(k.y-.2)-.13), marco=max(abs(an-1.02)-.1,abs(k.y-.2)-.165);
        alb=mix(alb,vec3(.008,.012,.016),smoothstep(.012,-.004,marco));
        luz=tono*1.35*smoothstep(.012,-.006,tira)*(.65+.35*sin(uT*3.-k.y*16.)); } }
    else if(id<3.5){ alb=vec3(.035,.06,.072); ru=.55; co=.35; }
    else if(id<4.5){ alb=vec3(.003,.009,.013); ru=.05; co=.8; vec3 w=gCab*rd; luz=cara(q.xy+w.xy/max(-w.z,.3)*.035)*1.25;
      float g=q.x*.8-q.y, v=visor(q.xy); luz+=vec3(.5,.85,1.)*(.085*smoothstep(-.60,-.57,g)*smoothstep(-.34,-.37,g)+.05*smoothstep(-.31,-.28,g)*smoothstep(-.21,-.24,g))*smoothstep(-.02,-.06,v)*smoothstep(-.1,.3,q.y); }
    else if(id<6.5){ vec2 c=p.xy-vec2(0.,-.55); float a=floor((atan(c.y,c.x)+PI/6.)/(PI/3.)), lat=.62+.38*sin(a*2.4+1.), tapa=smoothstep(.062,.056,hexa(c,0.)); alb=tono*.3;
      luz=mix(tono*lat,mix(tono,vec3(1.),.55),tapa)*(1.05+.25*sin(uT*2.4)); ru=.12; }
    else if(id<7.5){ alb=tono*.4; luz=mix(tono,vec3(1.),.25)*(1.2+.45*sin(uT*3.2)); ru=.2; }
    else if(id<8.5){ alb=tono*.2; ru=.3; co=.4; luz=mix(tono*1.05,vec3(.75,1.,1.)*1.6,.75*pow(clamp(dot(n,v),0.,1.),5.)); }
    else if(id<9.5){ alb=vec3(.09,.13,.15); ru=.3; me=.7; }
    else { float k=length(vec2(q.z,q.y+.02)), fuera=step(.8,abs(q.x)); alb=vec3(.006,.009,.011); ru=.2;
      luz=tono*1.7*max(fuera*smoothstep(.02,.008,abs(k-.105)),smoothstep(.02,.012,abs(abs(q.x)-.755))*step(.2,k)); }
    float nl=dot(n,Lm), dif=clamp(nl,0.,1.)*so, env=clamp(.55+.45*n.y,0.,1.), bor=pow(clamp(dot(n,Bm)*.5+.5,0.,1.),3.);
    float fr=.045+.955*pow(clamp(1.-dot(n,v),0.,1.),5.);
    vec3 rw=r; rw.xz=rw.xz*G; vec3 nw=n; nw.xz=nw.xz*G;
    vec3 col=alb*(1.-me)*(vec3(.88,.97,1.)*2.6*dif+vec3(.2,.42,.5)*env*ao*.9+vec3(.1,.5,.62)*bor*ao*.8);
    col+=(alb+.05)*(1.-me)*vec3(.1,.7,1.)*clamp(-n.y,0.,1.)*smoothstep(-.45,-1.1,p.y)*1.3;
    col+=alb*vec3(.2,.7,1.)*.5*clamp(-n.y*.5+.35,0.,1.)*ao;
    vec3 ref=estudio(normalize(mix(rw,nw,ru*ru)));
    col+=ref*mix(vec3(fr),alb*2.2+.1,me)*co*mix(.35,1.,ao)*(1.-ru*.5);
    vec3 hh=normalize(Lm+v); col+=vec3(1.,.97,.92)*ggx(n,hh,ru)*so*max(nl,0.)*mix(.05,.4,me)*co*1.6;
    col+=mix(vec3(.2,.8,1.),tono,.8)*pow(clamp(1.-dot(n,v),0.,1.),4.2)*(.3+.7*clamp(abs(nw.x)*.9+nw.y*.35,0.,1.))*1.5*ao*(id>3.5&&id<4.5?.4:1.);
    col+=luz;
    col=mix(col,1.-exp(-col*1.12),.82); col=pow(max(col,0.),vec3(.4545));
    sal=vec4(col*cubre,cubre);
  }
  salida=sal+fg*(1.-sal.a);
}`;
