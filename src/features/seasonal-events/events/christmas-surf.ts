import type { SceneStage } from '../scene-kit/scene'

import { createShaderCanvas } from '../scene-kit/shader'

export type ChristmasSurf = {
	dispose: () => void
	draw: (params: { context: CanvasRenderingContext2D; time: number }) => void
}

// The moving edge of the sea: swell that steepens and breaks, then thin sheets
// sliding up the sand. `sh` repeats the shoreline of the beach scene, so the two
// must change together.
// g: stage width, stage height, and pixel ratio. b: horizon and beach unit.
// e: height of the shoreline at the left and right edges. t: seconds.
const SURF_SHADER = `precision highp float;uniform vec3 g;uniform vec2 b,e;uniform float t;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float m(vec2 p){return n(p)*.54+n(p*2.1+7.)*.29+n(p*4.3+3.)*.17;}
vec4 o=vec4(0.);
void put(vec3 c,float a){a=clamp(a,0.,1.);o=vec4(c*a,a)+o*(1.-a);}
void main(){float W=g.x,H=g.y,k=g.z,U=b.y,hor=b.x;float x=gl_FragCoord.x/k;float y=H-gl_FragCoord.y/k;float q=x/W;
float sh=H*mix(e.x,e.y,smoothstep(0.,1.,q))+(sin(q*6.3+1.2)*4.+sin(q*15.+4.)*2.)*U;
float X=x/U;
float sea=1.-smoothstep(-5.*U,2.*U,y-sh);
for(int i=0;i<5;i++){float f=float(i);float c=f/5.+t*.013;float v=fract(c);float id=floor(c)*5.+f;
 float yw=mix(hor+4.*U,sh-6.*U,pow(v,1.5))+(n(vec2(X/mix(90.,210.,v),id*3.7))-.5)*mix(1.5,13.,v)*U;
 float s=mix(1.6,13.,pow(v,1.25))*U;float d=(y-yw)/s;
 float on=smoothstep(0.,.18,v)*(1.-smoothstep(.86,1.,v))*sea;
 float seg=smoothstep(.36,.62,m(vec2(X/mix(42.,150.,v)+id*9.,id)));
 put(vec3(.155,.1,.18),on*.6*smoothstep(-.12,.16,d)*(1.-smoothstep(.1,1.7,d))*(.45+.55*seg));
 put(vec3(.93,.68,.56),on*.42*smoothstep(-.3,-.05,d)*(1.-smoothstep(-.02,.2,d))*(.3+.7*seg));
 float brk=smoothstep(.3,.62,v)*seg;
 vec2 F=vec2(X/mix(5.,13.,v)+id*5.,d*1.9-t*.12+id);
 float body=m(F);
 float foam=smoothstep(-.14,.06,d+(body-.5)*.3)*smoothstep(0.,.42,body+.3-d*.62);
 put(mix(vec3(.94,.79,.72),vec3(.58,.44,.5),clamp(d*.75+(.5-body)*.8,0.,1.)),on*brk*foam*.74);
}
for(int i=0;i<2;i++){float f=float(i);float c=t*.04+f*.5;float v=fract(c);float id=floor(c)*2.+f;
 float up=sin(3.14159*pow(v,.62));
 float far=(24.+34.*n(vec2(X/190.,id*5.3))+9.*n(vec2(X/46.,id*2.1+9.))+2.5*n(vec2(X/11.,id)))*(1.-.6*smoothstep(.55,.9,q));
 float ye=sh-6.*U+up*far*U;float d=(ye-y)/U;
 float on=smoothstep(0.,.12,v)*(1.-smoothstep(.5,.97,v))*(1.-smoothstep(.64,.8,q));
 float inside=smoothstep(-.3,.7,d)*smoothstep(-9.*U,3.*U,y-sh);
 float dep=clamp((y-hor)/(H-hor),0.,1.);
 put(mix(vec3(.72,.47,.4),vec3(.24,.19,.33),smoothstep(.2,.95,dep)),on*.5*inside);
 vec2 L=vec2(X/15.+id*3.,(y-ye)/U/6.);
 float web=abs(m(L)-.5);float w2=abs(m(L*1.9+20.)-.5);
 float lace=(1.-smoothstep(.0,.045,web))*.7+(1.-smoothstep(0.,.04,w2))*.35;
 put(vec3(.95,.8,.73),on*inside*lace*.5*exp(-d/11.));
 float lip=exp(-pow((d-1.1)/(.8+1.1*n(vec2(X/17.,id+4.))),2.));
 put(vec3(1.,.87,.79),on*lip*(.4+.45*n(vec2(X/38.,id+7.)))*smoothstep(-9.*U,3.*U,y-sh));
}
gl_FragColor=o;}`

/** Draws nothing without WebGL: still water and sand are enough. */
export function createChristmasSurf({
	beachUnit,
	horizon,
	shoreEnds,
	stage,
}: {
	beachUnit: number
	horizon: number
	shoreEnds: readonly [left: number, right: number]
	stage: SceneStage
}): ChristmasSurf {
	const { height, pixelRatio, width } = stage
	const shader = createShaderCanvas({
		fragmentSource: SURF_SHADER,
		hasAlpha: true,
	})

	return {
		dispose: () => shader?.dispose(),
		draw: ({ context, time }) => {
			const surf = shader?.render({
				height: Math.round((height - horizon) * pixelRatio),
				uniforms: {
					b: [horizon, beachUnit],
					e: shoreEnds,
					g: [width, height, pixelRatio],
					t: time,
				},
				width: Math.round(width * pixelRatio),
			})
			if (surf) context.drawImage(surf, 0, horizon, width, height - horizon)
		},
	}
}
