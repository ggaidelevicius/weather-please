const HEADER = `#version 300 es
precision highp float;precision highp sampler3D;
`

export const FULL_SCREEN_VERTEX_SHADER = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

// Follows the light behind every pixel past the hole. Each path records where it
// enters and leaves the slab of gas, up to four times, then its final direction.
export const TRACE_SHADER = `${HEADER}uniform vec2 r;uniform vec4 view;uniform vec2 roll;uniform float camY;
layout(location=0) out vec4 a0;layout(location=1) out vec4 b0;layout(location=2) out vec4 a1;layout(location=3) out vec4 b1;
layout(location=4) out vec4 a2;layout(location=5) out vec4 b2;layout(location=6) out vec4 a3;layout(location=7) out vec4 b3;
const float SLAB=.30;
bool within(vec3 p){float q=length(p.xz);return abs(p.y)<SLAB&&q>1.75&&q<7.4;}
void main(){vec2 uv=2.*(gl_FragCoord.xy/r-view.xy);uv.x*=r.x/r.y;uv=vec2(roll.x*uv.x+roll.y*uv.y,-roll.y*uv.x+roll.x*uv.y)*view.z;
vec3 P=vec3(0.,camY,view.w),f=normalize(vec3(0.,-camY*.9,-view.w)),R=normalize(cross(f,vec3(0.,1.,0.))),U=cross(R,f);
vec3 V=normalize(f+R*uv.x+U*uv.y),M=cross(P,V);float h2=dot(M,M);
vec4 A[4],B[4];for(int i=0;i<4;i++){A[i]=vec4(0.);B[i]=vec4(0.);}
float turn=0.,h1=sqrt(h2);int n=0;bool on=false,cap=false;vec3 start=P;vec3 old=P;
for(int i=0;i<1400;i++){float d=length(P);float dt=clamp(d<2.6?d*.0085:d*.02,.008,.1);old=P;turn+=h1/(d*d)*dt;P+=V*dt;V+=-1.5*h2*P/pow(dot(P,P),2.5)*dt;
if(dot(P,P)<1.){cap=true;break;}
bool w=within(P)&&turn<4.7;if(w&&!on){start=P;on=true;}
if(on&&(!w||length(P-start)>1.7)){if(n<4){A[n]=vec4(start,1.);B[n]=vec4(P,0.);n++;}on=w;start=P;}
if(d>16.&&dot(P,V)>0.)break;}
vec3 g=normalize(V);B[0].w=g.x;B[1].w=g.y;B[2].w=g.z;// Light that goes right round the hole makes a ring thinner than a pixel, so it is drawn as a smooth line.
float e=(h1-2.618)/max(.007,1.1*fwidth(h1));B[3].w=exp(-e*e)+(cap?2.:0.);
a0=A[0];b0=B[0];a1=A[1];b1=B[1];a2=A[2];b2=B[2];a3=A[3];b3=B[3];}`

// Walks each recorded path through the gas, then adds the ring of light and the
// stars behind it.
export const SHADE_SHADER = `${HEADER}uniform sampler2D T0,T1,T2,T3,T4,T5,T6,T7;uniform sampler3D N;uniform float t;out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// Gas near the hole laps gas further out. Two copies fade in and out of phase so it never winds up tight.
vec4 gas(vec3 p,float q){float ph=atan(p.x,p.z)/6.2831853;float om=.62*pow(q,-1.5);vec4 s=vec4(0.);
for(int i=0;i<2;i++){float c=fract(t/46.+float(i)*.5);float w=1.-abs(2.*c-1.);float a=ph-om*(c-.5)*46./6.2831853*1.6+float(i)*.37;
vec4 lo=textureLod(N,vec3(a*2.+q*.11,q*.33,p.y*.9+.2),0.);
vec3 e=vec3(a*5.+lo.g*.22,q*1.15+(lo.r-.5)*.30,p.y*1.9);vec4 mi=textureLod(N,e,0.);
vec4 hi=textureLod(N,vec3(a*6.+mi.g*.10,q*5.6+(lo.g-.5)*.9+(mi.r-.5)*.22,p.y*3.+mi.r*.3),0.);
s+=w*vec4(lo.r,mi.r,hi.b,hi.a);}return s;}
float thick(float q){return .022+.082*smoothstep(2.1,6.4,q);}
float body(vec3 p,float q,vec4 g){float h=thick(q)*(.35+1.5*g.x*g.x);float y=(p.y-(g.y-.45)*h*2.1)/h;
float d=exp(-y*y*1.35);
float torn=mix(1.,smoothstep(.34,.70,g.y*.6+g.x*.4+.06),smoothstep(2.4,4.6,q)*.94);
float strand=.10+2.7*pow(g.z,2.6)+.5*g.w*g.w;
return d*torn*strand*smoothstep(1.95,2.32,q)*(1.-smoothstep(5.4,7.1,q+(g.x-.5)*1.5));}
void run(vec4 A,vec4 B,inout vec3 L,inout float T,float j){if(A.w<.5||T<.015)return;vec3 S=A.xyz,D=B.xyz-A.xyz;
// Skip the empty space above and below, so every step lands in gas.
float cap=thick(max(length(A.xz),length(B.xz)))*3.4;
if(abs(D.y)>1e-4){float u=(-cap-S.y)/D.y,v=(cap-S.y)/D.y;float lo=clamp(min(u,v),0.,1.),hi=clamp(max(u,v),0.,1.);if(hi<=lo)return;S+=D*lo;D*=hi-lo;}else if(abs(S.y)>cap)return;
float len=length(D);int n=int(clamp(len*22.,10.,30.));float ds=len/float(n);
for(int i=0;i<n;i++){vec3 p=S+D*((float(i)+j)/float(n));float q=length(p.xz);if(q<1.95||q>7.2)continue;float lim=thick(q)*3.4;if(abs(p.y)>lim)continue;
vec4 g=gas(p,q);float d=body(p,q,g);if(d<.004)continue;
// Light comes from the hot inner rim, so each fold is bright on that side and shaded on the other.
vec3 s=vec3(p.x*(1.-.20/q),p.y*.72,p.z*(1.-.20/q));float qs=q-.20;float dl=body(s,qs,gas(s,qs));
float lit=exp(-dl*2.3)*1.45+.05;float rim=clamp((d-dl)*1.6+.5,0.,1.);
float heat=exp(-(q-2.)*.92);vec3 hot=vec3(1.,.985,.95),warm=vec3(1.,.83,.66),cool=vec3(.60,.35,.21);
vec3 c=mix(mix(cool,warm,smoothstep(.02,.2,heat)),hot,smoothstep(.1,.42,heat));
float glow=9.5*pow(heat,1.18)*(.5+.75*d);float scat=(.10+1.9*pow(2.2/q,2.2))*lit*(.12+1.5*rim*rim);
float k=d*mix(9.,15.,smoothstep(3.,6.,q));float a=1.-exp(-k*ds);
L+=T*c*(glow+scat)*a;T*=1.-a;}}
void main(){ivec2 x=ivec2(gl_FragCoord.xy);vec4 A0=texelFetch(T0,x,0),B0=texelFetch(T1,x,0),A1=texelFetch(T2,x,0),B1=texelFetch(T3,x,0),A2=texelFetch(T4,x,0),B2=texelFetch(T5,x,0),A3=texelFetch(T6,x,0),B3=texelFetch(T7,x,0);
vec3 L=vec3(0.);float T=1.;float j=hash(gl_FragCoord.xy);
run(A0,B0,L,T,j);run(A1,B1,L,T,j);run(A2,B2,L,T,j);run(A3,B3,L,T,j);
L+=T*vec3(1.,.86,.68)*1.5*mod(B3.w,2.);
if(B3.w<1.5){vec3 g=vec3(B0.w,B1.w,B2.w);vec2 s=vec2(atan(g.z,g.x)*95.,asin(clamp(g.y,-1.,1.))*95.);vec2 c=floor(s);float m=hash(c);
vec2 e=fract(s)-.5-(vec2(hash(c+7.),hash(c+13.))-.5)*.7;L+=T*vec3(.8,.86,1.)*step(.955,m)*exp(-dot(e,e)*420.)*(.12+pow(hash(c+3.),6.)*1.6);}
o=vec4(L,1.);}`

// Spreads the brightest light, then turns it into screen colors.
export const FINISH_SHADER = `${HEADER}uniform sampler2D C;uniform vec2 r;uniform float gain;out vec4 o;
vec3 soft(vec2 u,float l){vec3 s=vec3(0.);float w=0.;vec2 px=exp2(l)/r;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float k=exp(-float(i*i+j*j)*.42);s+=k*textureLod(C,u+vec2(i,j)*px*.8,l).rgb;w+=k;}return s/w;}
// Only the hottest light spreads, so the dust keeps its detail.
vec3 hi(vec2 u,float l){vec3 s=soft(u,l);float v=dot(s,vec3(.2126,.7152,.0722));return s*v/(v+.42);}
void main(){vec2 u=gl_FragCoord.xy/r;vec3 c=texture(C,u).rgb*.4+.15*(textureOffset(C,u,ivec2(1,0)).rgb+textureOffset(C,u,ivec2(-1,0)).rgb+textureOffset(C,u,ivec2(0,1)).rgb+textureOffset(C,u,ivec2(0,-1)).rgb);
vec3 b=hi(u,2.)*.16+hi(u,3.6)*.17+hi(u,5.)*.19*vec3(.98,1.,1.)+hi(u,6.3)*.26*vec3(.93,1.,1.02)+hi(u,7.4)*.24*vec3(.88,1.,1.05);
c=c*.9+b;c*=gain;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));o=vec4(max(c,vec3(.018,.02,.026)),1.);}`
