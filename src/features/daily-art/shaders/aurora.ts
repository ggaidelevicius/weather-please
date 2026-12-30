import type { StyleShader } from './style-shader'

import { NIGHT_SKY_SHADER } from './night-sky'

// The layer is a map of the ground below the curtains, with tables of what changes
// along each curtain in its bottom rows.
const MAP_WIDTH = 4096
const MAP_HEIGHT = 448
const TABLES = 4

// Compositions: 0 is three curtains, one behind another, and 1 one tall curtain.
export const AURORA_SHADER: StyleShader = {
	fragment: /* glsl */ `${NIGHT_SKY_SHADER}
// How far the curtains are bent at this point of the ground.
vec2 bend(vec2 at) {
	float row = TABLES * 3. + clamp((at.y - NEAR) / (FAR - NEAR), 0., 1.) * (MAP.y - TABLES * 3.);
	return textureLod(layer, vec2(at.x / ASIDE * .5 + .5, max(row, TABLES * 3. + .5) / MAP.y), 0.).xy;
}

// The rays, the gaps, and the height at this point along a curtain.
vec3 cloth(float along, float which) {
	float x = clamp(along / ASIDE * .5 + .5, 0., .9999) * TABLES;
	return textureLod(layer, (vec2(fract(x) * (MAP.x - 1.), which * TABLES + floor(x)) + .5) / MAP, 0.).xyz;
}

vec3 draw(vec2 p, vec2 u) {
	Night n = night();
	float veil = 0., haze = 0.;
	// Looks up at curtains that hang in space. Each step samples them higher up.
	vec3 ray = vec3(p.x, p.y * .878 + .551, 1.01 - p.y * .479);
	vec2 ground = rot((s[4] - .5) * (C == 0 ? .9 : .5)) * (ray.xz / max(ray.y, .1));
	// Hides the gaps between steps, differently in each pass of a preview.
	float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))) + J.x);
	vec3 sum = vec3(0), hem = deep(n.light, .6) * 1.15, body = mix(mix(n.body, b * 1.6, .3), n.smoke * 1.3, n.black);
	// A taller curtain needs closer steps.
	const float STEPS = C == 0 ? 34. : 64.;
	for (float i = 0.; i < STEPS; i++) {
		float h = (i + grain) / STEPS;
		float lift = h * h;
		vec2 at = ground * (1. + lift * (C == 0 ? .9 : 1.7));
		// The rest of the ray is beyond the last curtain, however far it bends.
		if (at.y + (s[2] - .5) * .3 > (C == 0 ? 5.5 : 3.45)) break;
		vec2 bent = bend(at);
		float depth = at.y + bent.x;
		// Three curtains, one behind another.
		float which = step(1.9, depth) + step(3., depth);
		float gap = depth - (which < .5 ? 1.45 : which < 1.5 ? 2.35 : 3.8);
		if (C == 1) {
			which = 0.;
			gap = depth - 1.75;
		}
		float width = .006 + .012 * depth;
		haze += exp(-gap * gap * 7. - lift * 5.);
		float sheet = exp(-gap * gap / (width * width));
		if (sheet < .01) continue;
		vec3 k = cloth(at.x + bent.y * .8, which);
		float rays = k.x, part = k.y, tall = k.z;
		if (C == 1) {
			part = .25 + .75 * part;
			tall *= 1.8;
		}
		float rise = lift / tall;
		float power = sheet * rays * part * exp(-rise * 4.6) * ss(1., .6, h) * ss(-.004, .016, lift) * (h * 2.5 + .02) * (1.1 - which * .22);
		vec3 tone = mix(hem, body, ss(-.02, C == 0 ? .07 : .035, rise));
		tone = mix(tone, b * .85, ss(.1, .45, rise));
		sum += tone * power;
		veil += power;
	}
	sum *= 34. / STEPS;
	haze *= 34. / STEPS;
	veil *= 34. / STEPS;
	vec3 k = a * mix(.1, .035, ss(-.5, .4, p.y));
	k += sum + b * haze * .0065;
	k += n.pale * pow(dot(k, vec3(.3, .5, .2)), 2.) * .5;
	k /= 1. + dot(k, vec3(.2126, .7152, .0722)) * 1.2;

	float crowd = .2 + 1.4 * ss(.38, .66, f3(p * 1.7 + s[0] * 20.));
	k += starField(p, 150., .45 * crowd, .7) * exp(-veil * .7);
	k += starField(p + 3.7, 42., .28 * crowd, .8) * exp(-veil * .5);
	k += starField(p + 8.1, 4., .25, 3.) * exp(-veil * .18);
	return k;
}
`,
	layer: {
		fragment: /* glsl */ `
vec4 fill() {
	float t = T * .008;
	vec2 i = floor(gl_FragCoord.xy);
	if (i.y < TABLES * 3.) {
		float which = floor(i.y / TABLES), along = ((mod(i.y, TABLES) + i.x / (MAP.x - 1.)) / TABLES * 2. - 1.) * ASIDE;
		float rays = .16 + 1.35 * no(vec2(along * 11. + which * 7., t * 5.)) * (.5 + no(vec2(along * 34., which * 5. + t * 8.)));
		float part = ss(.28, .72, no(vec2(along * .8 + s[3] * 30. + which * 11., t * 1.5)));
		float tall = .35 + 1.4 * no(vec2(along * 2.2 + which * 3., t * 2. + 40.));
		return vec4(rays, part, tall, 0);
	}
	vec2 at = vec2((gl_FragCoord.x / MAP.x * 2. - 1.) * ASIDE, mix(NEAR, FAR, (gl_FragCoord.y - TABLES * 3.) / (MAP.y - TABLES * 3.)));
	vec2 q = at * vec2(.85, .42) + s1.xy * 40.;
	float wave = no(q + vec2(t, 0)) - .5;
	float curl = no(q * 2.3 + wave * 2. + vec2(9., t * 1.6)) - .5;
	return vec4((wave * 1.15 + curl * .46) * (C == 0 ? 1. : .8) + (s[2] - .5) * .3, curl, 0, 0);
}
`,
		getSize: () => ({ height: MAP_HEIGHT, width: MAP_WIDTH }),
	},
	shared: /* glsl */ `
#define MAP vec2(${MAP_WIDTH}, ${MAP_HEIGHT})
// How far the map reaches to either side, and its near and far ends.
#define ASIDE (6. * max(R.x / R.y, 1.))
#define NEAR -1.5
#define FAR 6.
// How many rows of tables each curtain has. Together they hold its whole length.
#define TABLES ${TABLES}.
`,
}
