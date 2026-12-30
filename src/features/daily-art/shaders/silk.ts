import type { StyleShader } from './style-shader'

import { getSoftSize } from './style-shader'

// Compositions: 0 hangs in diagonal folds, 1 fans out from beyond a corner, 2 hangs
// in shallow curves, 3 is seen from close by, and 4 turns around a far corner.
export const SILK_SHADER: StyleShader = {
	fragment: /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	return soft().rgb;
}
`,
	// Cloth is soft all over, so the whole picture is a layer.
	layer: {
		fragment: /* glsl */ `
float folds(float x, float w) {
	return .31 * sin(x * 3.1) + .19 * sin(x * 7.3 + w * 2.) + .035 * sin(x * 17. + w * 3.);
}

float ht(vec2 p) {
	float t = T * .005, w;
	vec2 drift = s[1] * 40. + vec2(t), other = s[2] * 40. - vec2(t);
	if (C == 0) {
		p = rot(-.35 - s[0] * .75) * p;
		w = f3(p * vec2(.55, .4) + drift) * 2.6 + f3(p * vec2(1.1, .5) + other) * .9;
		return .5 + folds(p.x * (1.5 + s[3] * .7) + w, w);
	}
	if (C == 1) {
		vec2 z = p - vec2((1.05 + s[0] * .25) * SIDE, 1.);
		float turn = atan(z.x, -z.y), l = length(z);
		w = f3(vec2(turn * 1.1, l * .32) + drift) * 2.1 + f3(vec2(turn * 2., l * .4) + other) * .7;
		return .5 + folds(turn * 3. + w, w) * (.25 + .5 * ss(.3, 1.7, l));
	}
	if (C == 2) {
		float x = p.x - (s[0] - .5) * .7;
		w = f3(p * vec2(.5, .7) + drift) * 2.2 + f3(p * vec2(.6, 1.1) + other) * .8;
		return .5 + folds(p.y * 1.9 - x * x * .8 + w * .85, w) * .85;
	}
	if (C == 3) {
		p = rot(-.5 * SIDE - (s[0] - .5) * .8) * p * .52;
		w = f3(p * vec2(.55, .4) + drift) * 2.6 + f3(p * vec2(1.1, .5) + other) * .9;
		return .5 + folds(p.x * 1.8 + w, w) * 1.7;
	}
	vec2 z = p - vec2((1.15 + s[0] * .2) * SIDE, s[3] < .5 ? -.85 : .85);
	float l = length(z), turn = atan(z.y, z.x);
	w = f3(vec2(l * .5, turn * .55) + drift) * 2.3 + f3(vec2(l * .9, turn * .7) + other) * .7;
	return .5 + folds(l * 1.6 + w * .8, w) * .5;
}

vec4 fill() {
	vec2 p = place();
	vec2 e = vec2(.004, 0);
	float h = ht(p), gx = (ht(p + e.xy) - h) / e.x, gy = (ht(p + e.yx) - h) / e.x;
	float side = C == 0 ? 1. : SIDE;
	// Eases the steepest folds, which would make the cloth look hard.
	float ease = C == 0 ? 1. : 1. / (1. + .17 * length(vec2(gx, gy)));
	vec3 n = normalize(vec3(-gx * ease, -gy * ease, 3.4));
	vec3 l = normalize(vec3(.75 * side, .5, .6));
	float df = max(dot(n, l), 0.), sp = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 34.);
	float w = ss(-.8, .95, p.x * side + p.y * .3);
	vec3 k = mix(a * .12, b * (C == 0 ? .62 : .68), pow(df, 1.6));
	k = mix(k, deep(c, .4) * .85, pow(df, 9.) * (C == 0 ? .65 : .36));
	return vec4(k * (.16 + .84 * w) * (.55 + .45 * h) + d * sp * .16 * w, 1);
}
`,
		getSize: getSoftSize,
	},
}
