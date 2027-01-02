import type { SeasonalEventLocation } from '../core/types'
import type { SceneSetup, SceneStage } from '../scene-kit/scene'

import {
	createLayer,
	createRandom,
	smoothstep,
	TAU,
} from '../scene-kit/drawing'
import { createShaderCanvas } from '../scene-kit/shader'
import { CITIES } from './earth-day-cities'
import { createEarthStars } from './earth-day-stars'

type View = {
	/** The longitude the globe turns towards, in degrees. */
	longitude: number
	/** How far the globe tips to bring a latitude into view, in degrees. */
	tilt: number
}

const MAP_WIDTH = 2048
const MAP_HEIGHT = 1024
const CITY_LIGHTS_SEED = 3
const CITIES_PER_SLICE = 4

const DEFAULT_VIEW: View = { longitude: 8, tilt: 46 }
// Degrees from the top of the globe down to home, which puts home near the
// middle of the part that shows, at any latitude.
const HOME_BELOW_HORIZON = 20
// Home starts a little to one side, and drifts across as the globe turns.
const LONGITUDE_LEAD = 14
const DEGREES_PER_SECOND = 0.35
const SUNRISE_SECONDS = 40

// The globe, its clouds, city lights, and thin blue line of air.
// `v` holds the radius, the top of the globe, the tilt, and pixels per unit.
// `cover` blends the globe into the sky over a pixel or so. Without it, the edge
// of the globe is jagged.
const EARTH_SHADER = `precision highp float;
uniform vec2 r;uniform vec4 v;uniform float t,rise;uniform sampler2D m;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 spot(vec2 d){float z=sqrt(max(0.,1.-dot(d,d)));float ca=cos(v.z),sa=sin(v.z);
return vec2(asin(clamp(-ca*d.y-sa*z,-1.,1.)),atan(d.x,ca*z-sa*d.y)+t);}
vec4 map(vec2 s){return texture2D(m,vec2(fract(s.y/6.28318+.5),.5-s.x/3.14159));}
void main(){vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);float R=v.x,px=v.w;vec2 d=(p-vec2(r.x*.5,v.y+R))/R;float q=length(d);
vec3 L=normalize(vec3(.86,mix(-.12,.2,rise),-.38));vec3 col=vec3(.043,.047,.062);
vec2 e=d/max(q,1e-4);float lim=dot(vec3(e.x,-e.y,0.),L);float day=smoothstep(-.28,.42,lim);float dawn=smoothstep(-.3,.05,lim)*(1.-smoothstep(.12,.5,lim));
float cover=smoothstep(-1.1,.9,(1.-q)*R);vec3 sky=col;
if(cover<1.){float a=max(0.,q-1.)*R/px;
col+=vec3(.20,.46,.95)*(exp(-a/7.)*.95+exp(-a/26.)*.3)*day;
col+=vec3(1.,.46,.2)*exp(-a/3.4)*dawn*1.0;col+=vec3(.9,.36,.3)*exp(-a/16.)*dawn*.2;
col+=vec3(.10,.24,.20)*(exp(-pow((a-9.)/4.,2.))*.5+exp(-a/9.)*.35)*(1.-day);
sky=col;}
if(cover>0.){if(q>1.)d=e*.9999;float z=sqrt(max(0.,1.-dot(d,d)));vec3 N=vec3(d.x,-d.y,z);
vec2 at=spot(d);float lat=at.x,lon=at.y;
vec3 g=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));vec4 M=map(at);
// Near the edge, one pixel covers a lot of ground, so coasts need more samples.
if(z<.5){float o=.375/R;M=(map(spot(d-vec2(0.,o)))+map(spot(d-vec2(0.,o/3.)))+map(spot(d+vec2(0.,o/3.)))+map(spot(d+vec2(0.,o))))*.25;}
float land=smoothstep(.35,.65,M.r+(fbm(g*42.)-.5)*.25);float l=dot(N,L);float lit=smoothstep(-.06,.34,l);
vec3 G=mix(vec3(.10,.15,.085),vec3(.36,.25,.14),smoothstep(.4,.6,fbm(g*6.)+.18*(1.-abs(abs(lat)-.42)*3.)));
vec3 S=mix(vec3(.012,.05,.115),G*.8,land);
float cl=fbm(g*5.+vec3(fbm(g*3.+2.)*2.4,0.,fbm(g*4.)*1.6)+vec3(t*.4,0.,0.));cl=smoothstep(.45,.74,cl);
float bump=fbm(g*5.+vec3(fbm(g*3.+2.)*2.4,0.,fbm(g*4.)*1.6)+vec3(t*.4,0.,0.)+L*.02);
S=mix(S,vec3(.78,.82,.88)*(.62+.7*(cl-smoothstep(.45,.74,bump))),cl*.88);
vec3 surf=S*lit*1.05;float tw=smoothstep(-.12,.02,l)*(1.-smoothstep(.02,.26,l));surf+=S*vec3(1.,.42,.2)*tw*.5;
surf+=S*vec3(.30,.42,.70)*.34;
float ci=M.g*(.35+1.3*n(g*220.))*smoothstep(.02,.25,z);surf+=vec3(1.,.70,.36)*pow(ci,1.35)*1.5*(1.-cl*.72)*(1.-smoothstep(-.1,.1,l));
float f=pow(1.-z,5.);surf=mix(surf,vec3(.16,.38,.78)*day+vec3(.9,.42,.24)*dawn*.35+vec3(.03,.07,.09)*(1.-day),clamp(f*1.15,0.,.9));
col=mix(sky,surf,cover);}
col=col/(1.+col*.22);gl_FragColor=vec4(col,1.);}`

/** Earth from orbit at sunrise, turned towards home when it is known. */
export function* createEarthDayScene({
	landMap,
	location,
	stage,
}: {
	landMap: HTMLImageElement
	location?: SeasonalEventLocation
	stage: SceneStage
}): SceneSetup {
	const { height, isCompact, pixelRatio, width } = stage
	const { longitude, tilt } = getView(location)
	const radius = Math.max(width * 1.02, height * 0.95)
	const top = height * (isCompact ? 0.86 : 0.685)
	const pixelWidth = Math.round(width * pixelRatio)
	const pixelHeight = Math.round(height * pixelRatio)

	const surfaceMap = yield* createSurfaceMap(landMap)
	yield
	const stars = createEarthStars({ radius, stage, top })
	yield

	const globe = createShaderCanvas({ fragmentSource: EARTH_SHADER })
	globe?.setTexture(surfaceMap)

	return {
		dispose: () => globe?.dispose(),
		// Every tab starts turned towards home, so this follows its age instead of
		// the time that tabs share.
		draw: ({ age, context }) => {
			const image = globe?.render({
				height: pixelHeight,
				uniforms: {
					r: [pixelWidth, pixelHeight],
					rise: 0.35 + 0.65 * smoothstep(age / SUNRISE_SECONDS),
					t: toRadians(longitude + LONGITUDE_LEAD - age * DEGREES_PER_SECOND),
					v: [
						radius * pixelRatio,
						top * pixelRatio,
						toRadians(tilt),
						pixelRatio,
					],
				},
				width: pixelWidth,
			})
			if (!image) {
				context.clearRect(0, 0, width, height)
				return
			}
			context.drawImage(image, 0, 0, width, height)
			if (!stars) return
			context.globalCompositeOperation = 'lighter'
			context.drawImage(stars, 0, 0, width, height)
			context.globalCompositeOperation = 'source-over'
		},
	}
}

/** Land in the red channel, with city lights added in the green one. */
function* createSurfaceMap(
	landMap: HTMLImageElement,
): Generator<undefined, HTMLCanvasElement, undefined> {
	const { canvas, context } = createLayer({
		height: MAP_HEIGHT,
		width: MAP_WIDTH,
	})
	context.drawImage(landMap, 0, 0, MAP_WIDTH, MAP_HEIGHT)
	context.globalCompositeOperation = 'lighter'
	yield

	const random = createRandom(CITY_LIGHTS_SEED)
	for (const [index, [latitude, longitude, size]] of CITIES.entries()) {
		if (index % CITIES_PER_SLICE === 0) yield
		const x = ((longitude + 180) / 360) * MAP_WIDTH
		const y = ((90 - latitude) / 180) * MAP_HEIGHT
		paintCityLight({
			context,
			opacity: 0.25 + size * 0.055,
			radius: 1.4 + size * 0.42,
			x,
			y,
		})
		for (let suburb = 0; suburb < size * 3; suburb += 1) {
			const angle = random() * TAU
			const distance = random() ** 0.7 * (3 + size * 1.5)
			paintCityLight({
				context,
				opacity: 0.1 + random() * 0.35,
				radius: 1.6,
				x: x + Math.cos(angle) * distance,
				y: y + Math.sin(angle) * distance,
			})
		}
	}
	return canvas
}

function getView(location: SeasonalEventLocation | undefined): View {
	if (!location) return DEFAULT_VIEW
	return {
		longitude: location.longitude,
		tilt: 90 - HOME_BELOW_HORIZON - location.latitude,
	}
}

function paintCityLight({
	context,
	opacity,
	radius,
	x,
	y,
}: {
	context: CanvasRenderingContext2D
	opacity: number
	radius: number
	x: number
	y: number
}): void {
	const light = context.createRadialGradient(x, y, 0, x, y, radius)
	light.addColorStop(0, `rgba(0,255,0,${opacity})`)
	light.addColorStop(1, 'rgba(0,255,0,0)')
	context.fillStyle = light
	context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function toRadians(degrees: number): number {
	return (degrees * Math.PI) / 180
}
