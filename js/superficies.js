// Sombreadores (GLSL) de los mundos: esferas negras dibujadas con líneas de luz.
// Cada sector tiene una superficie que cuenta de qué trata.

const COMUN = `#version 300 es
precision highp float;
out vec4 salida;
uniform vec2 uTam;
uniform float uT;
uniform vec3 uA;   // color del sector
uniform vec3 uB;   // acento
#define TAU 6.2831853
float h11(float n){ return fract(sin(n*127.1)*43758.5453); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float ruido(vec3 x){
  vec3 i=floor(x), f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*ruido(p); p=p*2.03+vec3(11.3,5.1,7.7); a*=.5; } return s/.97; }
`;

const ESFERA = `
#define R .738
struct Sup { vec3 color; vec3 luz; float brillo; };
float gPx;   // cuánto mide un píxel sobre la esfera en este punto
/** Tubo de luz: línea nítida de medio ancho w a distancia d, con su resplandor. Nunca baja de un píxel. */
float tubo(float d, float w){ float k=max(w,gPx*.7); d=abs(d); return smoothstep(k+gPx,max(k-gPx,0.),d)*min(1.,.35+w/k)+.38*exp(-d/(k*3.+.004)); }
/** Ruido y fbm con su gradiente exacto (yzw). Tres octavas: costas limpias, sin pelusa. No se usa fwidth: evaluado sobre el fbm, una Radeon integrada perdía el contexto. */
vec4 ruidog(vec3 x){
  vec3 i=floor(x), f=fract(x), u=f*f*f*(f*(f*6.-15.)+10.), v=30.*f*f*(f*(f-2.)+1.);
  float a=h31(i), b=h31(i+vec3(1,0,0)), c=h31(i+vec3(0,1,0)), d=h31(i+vec3(1,1,0)), e=h31(i+vec3(0,0,1)), g=h31(i+vec3(1,0,1)), h=h31(i+vec3(0,1,1)), j=h31(i+vec3(1,1,1));
  float k1=b-a, k2=c-a, k3=e-a, k4=a-b-c+d, k5=a-c-e+h, k6=a-b-e+g, k7=-a+b+c-d+e-g-h+j;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
    v*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z, k2+k5*u.z+k4*u.x+k7*u.z*u.x, k3+k6*u.x+k5*u.y+k7*u.x*u.y));
}
vec4 fbmg(vec3 p){ vec4 s=vec4(0); float a=.5, k=1.; for(int i=0;i<3;i++){ vec4 n=ruidog(p); s+=a*vec4(n.x,n.yzw*k); p=p*2.03+vec3(11.3,5.1,7.7); a*=.5; k*=2.03; } return s/.875; }
/** Curva de nivel h=c de un campo con gradiente h.yzw en el punto q; w va en píxeles. */
float fino(){ return clamp(uTam.y/320.-.2,.05,1.); }   // en pequeño, menos resplandor: los trazos se empastan
float enPixeles(vec4 h, vec3 q){ return max(length(h.yzw-q*dot(h.yzw,q))*gPx*1.9,1e-4); }
float nivel(vec4 h, vec3 q, float c, float w){ float d=abs(h.x-c)/enPixeles(h,q), k=w*max(1.,uTam.y/420.); return smoothstep(k+1.,k-.6,d)+.34*fino()*exp(-d/(k*3.2)); }
float curvas(vec4 h, vec3 q, float n, float w){ float g=enPixeles(h,q)*n, d=abs(fract(h.x*n)-.5)/g, k=w*max(1.,uTam.y/420.); return (smoothstep(k+1.,k-.6,d)+.28*fino()*exp(-d/(k*3.)))*mix(.18,1.,smoothstep(.4,.1,g)); }
float celdas(vec3 x, out float f2, out vec3 centro){
  vec3 i=floor(x), f=fract(x); float f1=9.; f2=9.; centro=vec3(0);
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++) for(int c=-1;c<=1;c++){
    vec3 g=vec3(a,b,c), o=g+h33(i+g)*.86+.07-f; float d=dot(o,o);
    if(d<f1){ f2=f1; f1=d; centro=x+o; } else if(d<f2) f2=d;
  }
  f1=sqrt(f1); f2=sqrt(f2); return f1;
}
vec2 polar(vec3 q){ return vec2(atan(q.z,q.x), asin(clamp(q.y,-1.,1.))); }
float marco(vec2 p, vec2 m, float r){ vec2 q=abs(p)-m+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
/** Meridianos y paralelos cada 15 grados. */
float reticula(vec3 q){ vec2 g=polar(q); float c=max(.08,cos(g.y)); return max(tubo((fract(g.y/.2618+.5)-.5)*.2618,.0012),tubo((fract(g.x/.2618+.5)-.5)*.2618*c,.0012)*step(.25,c)); }
`;

// Cada mundo es una esfera negra: `luz` son sus trazos encendidos y `color`, el cristal que queda debajo.
const MOTIVOS = {
  despegue: `
Sup superficie(vec3 q, float t){
  vec4 h=fbmg(q*2.1+3.1); h.yzw*=2.1; float tierra=smoothstep(.49,.53,h.x);
  float ciudad=tierra*smoothstep(.64,.82,ruido(q*26.))*smoothstep(.42,.62,ruido(q*4.+2.));
  vec3 luz=uA*(nivel(h,q,.51,1.1)*1.15+(nivel(h,q,.58,.5)+nivel(h,q,.65,.5))*.5+reticula(q)*.2*(1.-tierra))+uB*ciudad*1.5;
  return Sup(uA*.11*tierra, luz, .5);
}`,
  datos: `
float aro(vec3 q, float e, float rad){ float f2; vec3 c; float k=celdas(q*e,f2,c); return tubo((k-rad)/e,.0045)+tubo((k-rad*.62)/e,.0015)*.55; }
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float filas=22., fy=floor(g.y*filas/1.57), n=max(6.,floor(66.*cos((fy+.5)*1.57/filas))), lx=(g.x/TAU+.5)*n;
  vec2 u=vec2(fract(lx)-.5, fract(g.y*filas/1.57)-.5); float id=h31(vec3(floor(lx),fy,3.));
  float encendido=step(.52,fract(id*7.+floor(t*.55+id*9.)*.37)), zona=smoothstep(.5,.54,fbm(q*2.1+20.))*step(abs(g.y),1.1);
  float dato=smoothstep(.34,.24,abs(u.x))*smoothstep(.3,.2,abs(u.y))*zona;
  float aros=aro(q+4.,2.1,.36)+aro(q+9.,4.6,.3)*.6;
  return Sup(uA*.03, uA*aros*(1.-dato*.7)+mix(uA*.22,uB*1.15,encendido)*dato, .5);
}`,
  redes: `
Sup superficie(vec3 q, float t){
  float f2; vec3 c; float f1=celdas(q*3.1+5.,f2,c), borde=(f2-f1)*.17, id=h31(floor(c*7.));
  float pulso=.5+.5*sin(t*1.6-length(q-vec3(.3,.2,.9))*9.+id*2.), nodo=f1/3.1;
  return Sup(uA*.05*smoothstep(.0,.08,borde), uA*tubo(borde,.006)*(.65+.75*pulso)+uB*(smoothstep(.034,.02,nodo)+tubo(nodo-.052,.0015)*.8)*(.45+.8*smoothstep(.1,1.,sin(t*1.3+id*TAU))), .5);
}`,
  lenguaje: `
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float filas=9., y=g.y*filas/1.57, fila=floor(y), c=cos((fila+.5)*1.57/filas), n=max(3.,floor(13.*c));
  float x=(g.x/TAU+.5)*n+t*.05*(h11(fila)-.5)*2.+h11(fila+3.)*5.; x=mod(x,n);
  float id=h31(vec3(floor(x),fila,1.)), largo=.22+.22*id, viva=step(.78,id)*(.5+.5*sin(t*1.2+id*40.));
  float d=marco(vec2((fract(x)-.5)*TAU/n*c,(fract(y)-.5)*.1744), vec2(largo*TAU/n*c,.052), .05), dentro=smoothstep(gPx,-gPx,d);
  vec3 tono=mix(uA,uB,step(.93,id));
  return Sup(uA*.03, tono*(tubo(d,.003)+dentro*(.05+viva*.85)), .5);
}`,
  prompts: `
Sup superficie(vec3 q, float t){
  vec3 o=normalize(vec3(-.3,.12,.94)); float d=acos(clamp(dot(q,o),-1.,1.));
  vec3 e=normalize(cross(o,vec3(0,1,0))), s=cross(e,o); float a=atan(dot(q,s),dot(q,e))/TAU+.5;
  float paso=.105, k=floor(d/paso), sentido=mod(k,2.)*2.-1., corte=fract(a*(2.+mod(k,3.))+t*.03*sentido+h11(k)), arco=step(.16+.3*h11(k+4.),corte);
  float aros=tubo((fract(d/paso)-.5)*paso,.002)*arco*step(2.5,k)*.75;
  return Sup(uA*.03, uA*(aros+tubo(d-.27,.011)*1.2+tubo(d-.215,.0015)*.7+tubo(d-.62,.005))+uB*smoothstep(.075,.03,d)*1.4+uB*tubo(d-.105,.003), .6);
}`,
  embeddings: `
Sup superficie(vec3 q, float t){
  float f2; vec3 c; float f1=celdas(q*2.7+8.,f2,c), id=h31(floor(c*9.)); vec3 cara=normalize(c-8.);
  float faceta=clamp(dot(cara-q,vec3(.6,.7,.3))*1.6+.4,0.,1.), estrella=smoothstep(.05,.012,f1/2.7);
  vec3 tono=mix(uA,uB,step(.86,id));
  return Sup(tono*(.03+.16*id*faceta), uA*tubo((f2-f1)*.2,.0025)*.85+mix(vec3(.85,.97,1.),uB,step(.86,id))*estrella*(.7+.5*sin(t*1.4+id*30.)), .7);
}`,
  rag: `
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float filas=6., y=g.y*filas/1.57, fila=floor(y), fy=fract(y), hy=1.57/filas, c=cos((fila+.5)*hy), n=max(5.,floor(40.*c));
  float x=(g.x/TAU+.5)*n, id=h31(vec3(floor(x),fila,7.)), alto=.56+.3*id, ancho=TAU/n*c;
  float d=marco(vec2((fract(x)-.5)*ancho,(fy-.08-alto*.5)*hy), vec2(ancho*.36,alto*.5*hy), .012), dentro=smoothstep(gPx,-gPx,d);
  float hallado=step(.9,fract(id*17.+floor(t*.16+id)*.31));
  return Sup(uA*.03, mix(uA,uB,hallado)*(tubo(d,.0022)*.9+dentro*(.04+hallado*.75))+uA*tubo((fy-.04)*hy,.002)*.7, .5);
}`,
  automatizacion: `
void engrane(vec3 q, vec3 o, float rad, float dientes, float ang, vec3 tono, inout vec3 c, inout vec3 luz){
  o=normalize(o); float d=acos(clamp(dot(q,o),-1.,1.)); if(d>rad*1.5) return;
  vec3 e=normalize(cross(o,vec3(0,1,0))), s=cross(e,o); float a=atan(dot(q,s),dot(q,e))+ang;
  float borde=rad*(1.+.1*smoothstep(-.4,.4,sin(a*dientes))), dentro=smoothstep(gPx,-gPx,d-borde);
  luz*=1.-smoothstep(rad*1.3,rad*1.1,d)*.92; c=mix(c,tono*.05,dentro);
  float rayos=smoothstep(.07,.03,abs(sin(a*2.5))*d)*step(rad*.34,d)*step(d,rad*.7);
  luz+=tono*(tubo(d-borde,.005)*1.1+tubo(d-rad*.72,.002)*.8+tubo(d-rad*.32,.003)+rayos*.35)+vec3(1.)*smoothstep(rad*.13,rad*.07,d);
}
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float filas=8., hy=1.57/filas, y=g.y/hy, fila=floor(y), cl=cos((fila+.5)*hy), n=max(4.,floor(20.*cl)), x=(g.x/TAU+.5)*n+h11(fila);
  float id=h31(vec3(floor(x),fila,2.)), an=TAU/n*cl, d=marco(vec2((fract(x)-.5)*an,(fract(y)-.5)*hy),vec2(an*.44,hy*.42),.03);
  float cinta=abs(g.y+.62), paquete=smoothstep(.05,.035,cinta)*step(.72,fract(g.x*4.-t*.22));
  vec3 c=uA*.03, luz=uA*tubo(d,.0014)*(.25+.35*id)+uA*step(.88,fract(id*13.))*smoothstep(0.,-.02,d)*.5;
  luz=luz*smoothstep(.06,.08,cinta)+uA*tubo(cinta-.062,.003)+uB*paquete;
  engrane(q,vec3(-.3,.3,.9),.42,12.,t*.3,uA,c,luz); engrane(q,vec3(.42,.05,.9),.29,8.,-t*.45+.2,uB,c,luz); engrane(q,vec3(.3,.72,.62),.24,7.,t*.5,uA,c,luz);
  return Sup(c, luz, .5);
}`,
  agentes: `
Sup superficie(vec3 q, float t){
  vec4 w=ruidog(q*1.5+t*.02); vec3 e=vec3(1.1,2.6,1.1), k=vec3(.8,2.1,.8);
  vec4 f=ruidog(q*e+w.x*k); f.yzw=f.yzw*e+w.yzw*1.5*dot(f.yzw,k);
  float rayo=smoothstep(.52,.72,ruido(q*4.+t*.3));
  return Sup(uA*.1*smoothstep(.45,.7,f.x), uA*curvas(f,q,14.,.7)*(.35+.9*rayo)+uB*nivel(f,q,.5,1.)*rayo*.8, .5);
}`,
  ajuste: `
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float y=g.y/.27, i=floor(y+.5), dy=(y-i)*.27, ok=step(abs(i),4.), cl=max(.2,cos(g.y));
  float n=max(2.,floor(5.*cos(i*.27))), x=(g.x/TAU+.5)*n+h11(i+9.)*3., celda=floor(x);
  float pos=.5+.3*sin(t*.35*(.6+h11(i+2.))+celda*2.+i), dx=(fract(x)-pos)*TAU/n*cl, r=length(vec2(dx,dy)), fuera=smoothstep(.066,.072,r);
  float riel=tubo(dy,.004)*fuera*(dx<0.?1.:.28);
  return Sup(uA*.03, ok*(uA*riel+uA*tubo(r-.066,.006)*1.1+uB*smoothstep(.03,.016,r)*1.2), .5);
}`,
  generativa: `
Sup superficie(vec3 q, float t){
  vec2 g=polar(q); float filas=13., hy=1.57/filas, fila=floor(g.y/hy), c=cos((fila+.5)*hy), n=max(4.,floor(50.*c)), x=(g.x/TAU+.5)*n;
  float lon=((floor(x)+.5)/n-.5)*TAU, lat=(fila+.5)*hy; vec3 pq=vec3(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon));
  float id=h31(vec3(floor(x),fila,floor(t*2.5))), liso=smoothstep(-.12,.12,sin(g.x-1.75+.25*sin(t*.3))+(fbm(q*3.)-.5)*1.1);
  float an=TAU/n*c, d=marco(vec2((fract(x)-.5)*an,(fract(g.y/hy)-.5)*hy),vec2(an*.4,hy*.4),.018), dentro=smoothstep(gPx,-gPx,d);
  float fp=fbm(pq*2.1+2.); vec4 fl=fbmg(q*2.1+2.); fl.yzw*=2.1;
  vec3 ruidoso=uA*(tubo(d,.0014)*.55+dentro*smoothstep(.42,.75,mix(fp,id,.6))*.85)+uB*dentro*step(.95,id);
  vec3 suave=uA*(curvas(fl,q,8.,.7)*.8+smoothstep(.55,.75,fl.x)*.18)+uB*nivel(fl,q,.6,1.);
  return Sup(uA*.03, mix(ruidoso,suave,liso), .5);
}`,
  etica: `
Sup superficie(vec3 q, float t){
  vec4 h=fbmg(q*1.9+13.); h.yzw*=1.9; float tierra=smoothstep(.5,.54,h.x);
  float ciudad=tierra*smoothstep(.62,.8,ruido(q*24.))*smoothstep(.4,.6,ruido(q*4.));
  return Sup(uA*.12*tierra, uA*(nivel(h,q,.52,1.1)*1.1+nivel(h,q,.6,.5)*.5)+uB*ciudad*1.4, .5);
}`,
};

// ANILLO: disco de partículas. ORBITAS: lunas en trayectorias. ESCUDO: malla hexagonal protectora.
const EXTRAS = { rag: 'ANILLO', embeddings: 'ANILLO', agentes: 'ORBITAS', etica: 'ESCUDO' };
const MECIDOS = new Set(['prompts', 'automatizacion', 'generativa']); // muestran siempre la misma cara y solo se balancean

const PRINCIPAL = `
vec4 sobre(vec4 a, vec4 b){ return a+b*(1.-a.a); }
mat3 giro(float ang){
  float a=.32,b=-.22; mat3 z=mat3(cos(a),sin(a),0,-sin(a),cos(a),0,0,0,1), x=mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b)), y=mat3(cos(ang),0,-sin(ang),0,1,0,sin(ang),0,cos(ang));
  return y*x*z;
}
const vec3 L=vec3(-.527,.594,.608);
#ifdef ANILLO
const vec3 N=vec3(-.27,.905,.329);
vec4 disco(vec3 P){
  float a=length(P)/R, k=smoothstep(1.2,1.22,a)*smoothstep(1.52,1.5,a), e=3.4/uTam.y;
  if(k<=0.) return vec4(0);
  float linea=0.; bool chico=uTam.y<200.; for(int i=0;i<(chico?1:4);i++){ float d=abs(a-(chico?1.36:1.225)-float(i)*.09); linea+=smoothstep(e*1.6+.004,e*.4,d)+.3*exp(-d/(e*3.+.006)); }
  float ang=atan(P.z,P.x), fila=floor((a-1.225)/.09), dato=step(.93,h31(vec3(fila,floor((ang-uT*(.05+.03*fila))*14.),2.)))*step(.3,fract((a-1.225)/.09))*step(fract((a-1.225)/.09),.7);
  float al=k*min(1.,linea*.85+dato*.8+.05);
  return vec4(mix(uA,uB,dato)*(linea*.95+dato+.08)*k,al);
}
#endif
#ifdef ORBITAS
vec4 orbita(vec2 p, float r, bool frente){
  vec4 s=vec4(0);
  for(int i=0;i<3;i++){
    float k=float(i); vec3 N=normalize(vec3(-.35+k*.42,.86-k*.12,.36)); float rad=R*(1.2+k*.135);
    vec3 P=vec3(p,-dot(N.xy,p)/N.z); float w=abs(length(P)-rad);
    if((P.z>0.)==frente) s=sobre(vec4(uA,.9)*(smoothstep(.011,.003,w)*.8+.25*exp(-w*60.)),s);
    vec3 u=normalize(cross(N,vec3(0,0,1))), v=cross(N,u); float a=uT*(.5-k*.12)+k*2.3; vec3 C=rad*(cos(a)*u+sin(a)*v);
    float rm=.066-k*.011, d=length(p-C.xy);
    if((C.z>0.)==frente && d<rm*1.1){
      vec3 n=vec3((p-C.xy)/rm,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
      vec3 c=uB*(.1+smoothstep(.55,.9,1.-n.z)*1.3)+vec3(1.)*smoothstep(.8,.95,n.z);
      s=sobre(vec4(c,1)*smoothstep(rm*1.04,rm*.96,d),s);
    }
  }
  return s;
}
#endif
#ifdef ESCUDO
vec4 malla(vec2 p, float r){
  float Re=R*1.14; if(r>Re) return vec4(0);
  vec3 n=vec3(p,sqrt(Re*Re-r*r))/Re; vec2 u=n.xy/(1.+n.z)*7.5, s=vec2(1.,1.7320508);
  vec4 c=floor(vec4(u,u-vec2(.5,1.))/s.xyxy)+.5, h=vec4(u-c.xy*s,u-(c.zw+.5)*s);
  bool m=dot(h.xy,h.xy)<dot(h.zw,h.zw); vec2 q=abs(m?h.xy:h.zw), id=m?c.xy:c.zw+.5;
  float e=max(dot(q,s*.5),q.x), fr=pow(1.-n.z,2.2), az=h31(vec3(id,4.)), late=smoothstep(.75,1.,sin(uT*.9+az*TAU));
  float a=(smoothstep(.44,.49,e)*(.2+.75*fr)+late*.2+fr*.2)*smoothstep(Re,Re-.012,r);
  return vec4(uA*a*1.1,a*.7);
}
#endif
void main(){
  vec2 p=(gl_FragCoord.xy*2.-uTam)/uTam.y; float px=2.4/uTam.y, r=length(p);
  float ang=GIRO; mat3 G=giro(ang); vec4 col=vec4(0);
  if(r<R+px){
    float z=sqrt(max(0.,R*R-r*r)); vec3 n=normalize(vec3(p,z)), q=G*n; gPx=px*.5/R/max(.22,n.z);
    Sup s=superficie(q,uT);
    float luz=smoothstep(-.14,1.02,dot(n,L)), fr=1.-n.z;
    vec3 c=(s.color+uA*.016)*(.35+luz*1.5);
    // Cristal negro: reflejo de una ventana de luz y borde encendido
    vec3 h=normalize(L+vec3(0,0,1)); float e=dot(n,h);
    c+=s.brillo*vec3(.75,.95,1.)*(pow(max(e,0.),90.)*.7+smoothstep(.93,.97,e)*.05);
    c+=s.luz*(.5+.6*smoothstep(-.7,.6,dot(n,L)))*mix(1.,.75,fr);
    c+=uA*(pow(fr,3.)*.55+smoothstep(.72,1.,fr)*.5)*(.45+.75*smoothstep(-.6,.7,dot(n,L)));
    c+=max(max(max(c.r,c.g),c.b)-.95,0.)*.55;   // lo muy encendido tira a blanco, como un tubo de verdad
    col=vec4(min(c,1.),1.)*smoothstep(R+px*.5,R-px*.5,r);
  }
  if(r>R-px){
    float d=max(0.,r-R), lado=.35+.65*smoothstep(-.8,.8,dot(p/r,normalize(L.xy)));
    float a=(smoothstep(px*2.2,px*.4,d)*.95+exp(-d*34.)*.42+exp(-d*11.)*.2*smoothstep(1.,.8,r))*lado;
    col=sobre(col,vec4(mix(uA,vec3(1.),.18)*a,a*.85));
  }
  #ifdef ANILLO
  vec3 P=vec3(p,-dot(N.xy,p)/N.z); vec4 an=disco(P);
  col=P.z>0.?sobre(an,col):sobre(col,an);
  #endif
  #ifdef ORBITAS
  col=sobre(orbita(p,r,true),sobre(col,orbita(p,r,false)));
  #endif
  #ifdef ESCUDO
  col=sobre(malla(p,r),col);
  #endif
  salida=col;
}`;

// Mundo sin explorar: un holograma de trazos que deja ver el otro lado.
const HOLOGRAMA = `${COMUN}${ESFERA}
float trazo(vec3 q, float px){
  vec2 g=polar(q); float c=max(.12,cos(g.y));
  float lat=abs(fract(g.y/.314+.5)-.5)*.314, lon=abs(fract(g.x/.393+.5)-.5)*.393*c;
  float l=max(smoothstep(px*1.5,px*.4,lat),smoothstep(px*1.5,px*.4,lon)*step(.2,c))*.5;
  vec2 u=g/vec2(.075,.075); u.x*=c; vec2 f=fract(u)-.5;
  return l+smoothstep(.34,.2,length(f))*smoothstep(.51,.55,fbm(q*1.9+uB*4.))*.85;
}
mat3 giro(float a){ float b=.3; return mat3(cos(a),0,-sin(a),0,1,0,sin(a),0,cos(a))*mat3(cos(b),sin(b),0,-sin(b),cos(b),0,0,0,1); }
void main(){
  vec2 p=(gl_FragCoord.xy*2.-uTam)/uTam.y; float px=2.4/uTam.y, r=length(p); vec3 tono=mix(uA,vec3(.55,.92,1.),.55); float a=0.;
  if(r<R){
    float z=sqrt(R*R-r*r); mat3 G=giro(uT*.12+uB.x*6.);
    float borde=px/max(.18,z/R)/R;
    a=trazo(G*vec3(p,z)/R,borde)*.72+trazo(G*vec3(p,-z)/R,borde)*.2+pow(1.-z/R,2.5)*.5+.05;
    a*=.72+.28*smoothstep(.0,.35,fract(p.y*.5+.5-uT*.14)); a*=.86+.14*sin(gl_FragCoord.y*1.6);
  }
  a+=smoothstep(px*1.6,0.,abs(r-R))*.75+exp(-max(0.,r-R)*22.)*step(R,r)*.16*smoothstep(1.,.85,r);
  a=min(a,1.)*.85; salida=vec4(tono*a,a);
}`;

export function fuenteDe(clave) {
  if (clave === 'holograma' || !MOTIVOS[clave]) return HOLOGRAMA;
  const giro = MECIDOS.has(clave) ? 'sin(uT*.22)*.34' : 'uT*.085+1.';
  return `${COMUN}#define GIRO (${giro})\n${EXTRAS[clave] ? `#define ${EXTRAS[clave]}\n` : ''}${ESFERA}${MOTIVOS[clave]}${PRINCIPAL}`;
}

/** Segundo color de cada mundo, en RGB 0-1: naranja para lo que destaca, hielo donde la luz es una sola. */
const NARANJA = [1, .56, .16], HIELO = [.84, .98, 1];
export const ACENTOS = {
  despegue: NARANJA, datos: NARANJA, redes: HIELO, lenguaje: NARANJA, prompts: HIELO, embeddings: NARANJA,
  rag: NARANJA, automatizacion: NARANJA, agentes: HIELO, ajuste: HIELO, generativa: NARANJA, etica: HIELO,
};
