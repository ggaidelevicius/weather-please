import type { SceneStage } from '../scene-kit/scene'

import { createLayer } from '../scene-kit/drawing'
import { createShaderCanvas } from '../scene-kit/shader'

// Many faint stars, fewer middling ones, and a handful of bright ones, in colours
// from warm to blue-white. `clump` thins them out in places, so they gather
// elsewhere. They fade into the air around the globe, and on its sunlit side.
// `v` holds the radius, the top of the globe, and pixels per unit.
const STARS_SHADER = `precision highp float;
uniform vec2 r;uniform vec3 v;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float u(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 stars(vec2 s,float cell,float density,float px,float power){vec2 q=s/cell,o=floor(q-.5);vec3 sum=vec3(0.);
for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 i=o+vec2(float(x),float(y));
float shown=clamp((density-u(i+3.1))*12.,0.,1.);float away=length(q-i-vec2(u(i+7.7),u(i+1.3)));
if(shown<=0.||away>.5)continue;
float d=away*cell,rank=u(i+9.2),heat=u(i+5.5);
vec3 tint=heat<.5?mix(vec3(1.,.78,.6),vec3(1.,.95,.9),heat*2.):mix(vec3(.92,.95,1.),vec3(.68,.8,1.),heat*2.-1.);
if(power>0.){float light=(.5+min(.16/(1.04-rank),3.4))*power;float w=max(.46+.2*log2(1.+light),.72/px);
float glow=max(light-.9,0.)*.05/(1.+d*d*.16)*(1.-away*2.)*(1.-away*2.);
sum+=(mix(tint,vec3(1.),.4)*exp(-d*d/(w*w))*min(light,2.)+tint*glow)*shown;}
else{float w=max(.5,.72/px);sum+=tint*exp(-d*d/(w*w))*(.1+.26*u(i+2.4)+min(.03/(1.004-rank),.6))*shown;}}
return sum;}
void main(){vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);float R=v.x,px=v.z;vec2 d=(p-vec2(r.x*.5,v.y+R))/R;
float q=length(d),a=max(0.,q-1.)*R/px;vec2 s=p/px;
float clump=n(vec3(s/95.,2.)),crowd=.25+.75*clump*clump;
float day=smoothstep(-.28,.42,dot(vec3(d.x,-d.y,0.)/max(q,1e-4),normalize(vec3(.86,.2,-.38))));
vec3 col=stars(s,6.5,.2*crowd,px,0.)+stars(s+23.,34.,.34*crowd,px,.5)+stars(s+41.,130.,.2,px,1.1);
col*=2.1*smoothstep(10.,60.,a)*(1.-smoothstep(0.,.55,day)*.6);
gl_FragColor=vec4(col/(1.+col*.22),1.);}`

/**
 * The stars behind the globe on black, to add to the picture of it. There is no
 * air to make them twinkle, so one painting lasts for the whole scene.
 */
export function createEarthStars({
	radius,
	stage,
	top,
}: {
	radius: number
	stage: SceneStage
	top: number
}): HTMLCanvasElement | null {
	const { pixelRatio } = stage
	const width = Math.round(stage.width * pixelRatio)
	const height = Math.round(stage.height * pixelRatio)
	const painter = createShaderCanvas({ fragmentSource: STARS_SHADER })
	const image = painter?.render({
		height,
		uniforms: {
			r: [width, height],
			v: [radius * pixelRatio, top * pixelRatio, pixelRatio],
		},
		width,
	})
	if (!image) return null

	const { canvas, context } = createLayer({ height, width })
	context.drawImage(image, 0, 0)
	painter?.dispose()
	return canvas
}
