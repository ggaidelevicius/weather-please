import type { SceneStage } from './scene'

import { createShaderCanvas } from './shader'

export type Water = {
	dispose: () => void
	/** Reflects everything drawn above `horizon` so far down to the bottom. */
	draw: (params: {
		context: CanvasRenderingContext2D
		horizon: number
		roughness?: number
		time: number
		/** Red, green, blue, and strength, each from 0 to 1. */
		tint?: readonly [number, number, number, number]
	}) => void
}

const DEFAULT_TINT = [0.03, 0.03, 0.06, 0.2] as const

// Turns the picture over and breaks it up with ripples that shorten towards the
// far shore.
const WATER_SHADER = `precision highp float;uniform sampler2D S;uniform vec2 r;uniform vec4 g;uniform float t,rough;uniform vec4 tint;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y)-.5;}
void main(){float y=(r.y-gl_FragCoord.y)/g.y;float x=gl_FragCoord.x/g.y;float D=g.z;float v=y/D;
float z=1./(v+.09);vec2 w=vec2((x-g.w*.5)*z*.0085,z*3.1);
float a=n(w*vec2(1.,1.5)+vec2(t*.10,t*.42))+.55*n(w*vec2(2.3,3.1)+vec2(-t*.16,t*.6))+.3*n(w*vec2(5.1,6.7)+vec2(t*.2,-t*.5));
float b=n(w*vec2(1.4,1.1)+vec2(9.-t*.12,t*.3));
float dy=a*(1.5+v*62.)*rough;float dx=b*(1.+v*16.)*rough;
float len=(1.2+v*26.)*rough;vec3 c=vec3(0.);float s=0.;float j=h(gl_FragCoord.xy)-.5;
for(int i=0;i<13;i++){float q=(float(i)-6.+j)/6.;float k=1.-q*q*.8;float yy=g.x-max(.8,y+dy+q*len);
c+=k*texture2D(S,vec2((x+dx)/g.w,yy/(r.y/g.y+g.x))).rgb;s+=k;}
c/=s;c*=1.-.34*v;c+=c*a*.35*v;c=mix(c,tint.rgb,tint.a);gl_FragColor=vec4(c,1.);}`

export function createWater({ stage }: { stage: SceneStage }): Water {
	const { height, pixelRatio, width } = stage
	const shader = createShaderCanvas({ fragmentSource: WATER_SHADER })

	return {
		dispose: () => shader?.dispose(),
		draw: ({ context, horizon, roughness = 1, time, tint = DEFAULT_TINT }) => {
			const depth = height - horizon
			const pixelWidth = Math.round(width * pixelRatio)
			const pixelHeight = Math.round(depth * pixelRatio)
			shader?.setTexture(context.canvas)
			const reflection = shader?.render({
				height: pixelHeight,
				uniforms: {
					g: [horizon, pixelRatio, depth, width],
					r: [pixelWidth, pixelHeight],
					rough: roughness,
					t: time,
					tint,
				},
				width: pixelWidth,
			})
			context.globalAlpha = 1
			context.globalCompositeOperation = 'source-over'
			if (reflection) {
				context.drawImage(reflection, 0, horizon, width, depth)
			} else {
				drawStillReflection({ context, horizon, stage, tint })
			}
		},
	}
}

/** A plain mirror image, for when there is no shader to add ripples. */
function drawStillReflection({
	context,
	horizon,
	stage,
	tint,
}: {
	context: CanvasRenderingContext2D
	horizon: number
	stage: SceneStage
	tint: readonly [number, number, number, number]
}) {
	const { height, pixelRatio, width } = stage
	const depth = height - horizon
	context.save()
	context.translate(0, horizon * 2)
	context.scale(1, -1)
	context.drawImage(
		context.canvas,
		0,
		(horizon - depth) * pixelRatio,
		width * pixelRatio,
		depth * pixelRatio,
		0,
		horizon - depth,
		width,
		depth,
	)
	context.restore()
	const [red, green, blue, strength] = tint
	context.fillStyle = `rgba(${red * 255},${green * 255},${blue * 255},${Math.min(1, strength + 0.2)})`
	context.fillRect(0, horizon, width, depth)
}
