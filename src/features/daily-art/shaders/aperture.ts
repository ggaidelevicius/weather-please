import type { StyleShader } from './style-shader'

// Compositions: 0 is one glowing shape, 1 a door left ajar, 2 a ring of light,
// 3 light thrown from a window, and 4 one long line.
export const APERTURE_SHADER: StyleShader = {
	fragment: /* glsl */ `
float sd(vec2 q, float k) {
	if (k < .34) return length(q) - .31;
	if (k < .67) {
		q.y += .1;
		q.y = q.y > 0. ? q.y : min(q.y + .42, 0.);
		return length(q) - .27;
	}
	vec2 z = abs(q) - vec2(.11, .22);
	return length(max(z, 0.)) + min(max(z.x, z.y), 0.) - .14;
}

vec3 shape(vec2 p, float br) {
	vec2 q = p - vec2(.36 + (s[0] - .5) * .24, 0);
	float r = sd(q, s[1]);
	float up = s[2] < .5 ? q.y : -q.y;
	vec3 k = a * .07 + mix(a, b, .5) * .2 * exp(-max(r, 0.) * (5. - br * .7));
	vec3 lo = deep(c, .45) * .17, hi = mix(c, d, .25) * .46;
	vec3 f = mix(lo, hi, ss(-.42, .4, up + .06 * br));
	f *= mix(1., .62, ss(-.2, .01, r));
	k += mix(b, c, .4) * .07 * exp(-max(r, 0.) * 14.);
	return mix(k, f, ss(.011, -.011, r));
}

vec3 door(vec2 p, float br) {
	float ground = -.2 - s[2] * .06, x = p.x * SIDE - (s[0] * .5 - .05) * min(R.x / R.y / 1.6, 1.);
	float r = abs(x) - .011 - .008 * s[1], away = max(r, 0.);
	float wall = ss(-.002, .002, p.y - ground);
	vec3 k = a * .07 + mix(a, b, .5) * .24 * exp(-away * (4.7 - br * .6)) * wall * (.55 + .45 * ss(.7, -.3, p.y));
	k += mix(b, c, .4) * .1 * exp(-away * 22.) * wall;
	// The light spreads and softens as it crosses the floor.
	float run = max(ground - p.y, 0.), spill = abs(x + run * .3) - .011 - .008 * s[1] - run * .62;
	vec3 lit = a * .03 + mix(a, b, .5) * .1 * exp(-max(spill, 0.) * 5.);
	lit += mix(deep(c, .4), c, .5) * .3 * ss(.006 + run * .3, -.004 - run * .3, spill) * exp(-run * (4.4 - br * .4));
	k += (1. - wall) * lit;
	return mix(k, mix(c, d, .35) * .62, ss(.0016, -.0016, r) * wall);
}

vec3 ring(vec2 p, float br) {
	vec2 q = p - vec2((s[0] - .5) * .5, 0);
	float l = length(q), r = abs(l - .345) - .004, away = max(r, 0.);
	float turn = .5 + .5 * dot(q / max(l, 1e-4), rot(s[1] * 6.283) * vec2(1, 0));
	float power = .22 + .78 * pow(turn, 1.6);
	vec3 k = a * .07 + mix(a, b, .5) * .34 * exp(-away * (6.9 - br * .8)) * power;
	k += mix(b, c, .45) * .22 * exp(-away * 24.) * power;
	if (l < .345) k *= mix(.55, 1., ss(.05, .34, l));
	return mix(k, mix(c, d, .4) * .75 * power, ss(.002, -.002, r));
}

vec3 windowLight(vec2 p, float br) {
	vec2 q = vec2(p.x * SIDE - (.22 + (s[0] - .5) * .3) * min(R.x / R.y / 1.6, 1.), p.y);
	q.x += q.y * .55;
	q.y += q.x * .1;
	// The edges soften as the light gets further from the window.
	float far = ss(.4, -.45, q.y), z = .012 + .06 * far;
	float lit = ss(-z, z, .235 + .03 * far - abs(q.x)) * ss(-z, z, .33 - abs(q.y));
	vec3 k = a * .07 + mix(a, b, .5) * .2 * exp(-length(max(abs(q) - vec2(.2, .3), 0.)) * (4.6 - br * .5));
	return mix(k, mix(mix(c, d, .25) * .483, deep(c, .45) * .221, far), lit);
}

vec3 longLine(vec2 p, float br) {
	float y = p.y - .06 - (s[0] - .5) * .24, r = abs(y) - .006 - .004 * s[1], away = max(r, 0.);
	float power = .3 + .7 * ss(-.95, .5, p.x * SIDE);
	vec3 k = mix(a, b, .5) * .3 * exp(-away * (y > 0. ? 4.2 - br * .4 : 7.5));
	k = a * .07 + (k + mix(b, c, .4) * .1 * exp(-away * 24.)) * power;
	return mix(k, mix(c, d, .35) * .62 * power, ss(.0018, -.0018, r));
}

vec3 draw(vec2 p, vec2 u) {
	float br = .5 + .5 * sin(T * .1);
	if (C == 0) return shape(p, br);
	if (C == 1) return door(p, br);
	if (C == 2) return ring(p, br);
	return C == 3 ? windowLight(p, br) : longLine(p, br);
}
`,
}
