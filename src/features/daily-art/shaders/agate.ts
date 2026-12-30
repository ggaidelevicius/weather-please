import type { StyleShader } from './style-shader'

// Compositions: 0 is one stone, 1 a close-up of its bands, 2 several small eyes,
// 3 bands that cross the screen, and 4 an open geode.
export const AGATE_SHADER: StyleShader = {
	fragment: /* glsl */ `
// Two random numbers for the crystal at q, with a blend one pixel wide where it
// meets the next crystal.
vec2 crystal(vec2 q, float pixel) {
	vec2 g = floor(q), f = fract(q), z1 = vec2(9), z2 = vec2(9), id1 = g, id2 = g;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 i = vec2(x, y), z = i + vec2(h2(g + i + 3.7), h2(g + i + 9.1)) - f;
		if (dot(z, z) < dot(z1, z1)) {
			z2 = z1;
			id2 = id1;
			z1 = z;
			id1 = g + i;
		} else if (dot(z, z) < dot(z2, z2)) {
			z2 = z;
			id2 = g + i;
		}
	}
	float inside = (dot(z2, z2) - dot(z1, z1)) / (2. * length(z2 - z1));
	vec2 one = vec2(h2(id1 + 5.5), h2(id1 + 1.2)), two = vec2(h2(id2 + 5.5), h2(id2 + 1.2));
	return mix(two, one, .5 + .5 * ss(0., pixel, inside));
}

vec3 geode(vec2 q, float r) {
	float rise = ss(.02, .3, r), bed = fb(q * 7. + s[2] * 30.);
	vec2 big = crystal(q * 46., 46. / R.y), small = crystal(q * 95. + 4., 95. / R.y);
	vec3 tone = mix(b, deep(c, .3), ss(.55, .75, bed) * .5) * .5;
	vec3 k = mix(a * .05, tone, (.25 + .75 * big.x * small.x) * ss(.25, .8, bed + rise * .25)) * mix(.2, 1.2, rise);
	return k + mix(c, d, .6) * (pow(small.y, 14.) * .8 + pow(big.y, 22.) * .7) * (.15 + .85 * rise) * ss(.3, .7, bed);
}

vec2 warp(vec2 p, vec2 q) {
	return vec2(f3(p + s[2] * 40.), f3(q + s[3] * 40.)) - .5;
}

vec3 draw(vec2 p, vec2 u) {
	// How far out the stone is, where that falls in its bands, how brightly it is
	// lit, and how much of it is crystal.
	float r, x, ed, cr = 0., sway = sin(T * .05) * .003;
	vec2 q = p, w;
	if (C == 0) {
		q = p - vec2(.44 + (s[0] - .5) * .3, -.05 + (s[1] - .5) * .3);
		w = warp(q * 1.9, q * 1.9);
		r = length((q + w * .62) * vec2(.8 + s[4] * .3, 1.)) + (fb(q * 5. + w * 3.) - .5) * .035 + sway;
		x = r * 9.;
		ed = ss(1.25, .28, r);
		cr = ss(.13, .08, r);
	} else if (C == 1) {
		q = (p - rot(s[0] * 6.283) * vec2(1.05, 0) * vec2(1.1, .75)) * .46;
		w = warp(q * 2.1, q * 2.1);
		r = length(q + w * .5) + (fb(q * 6. + w * 3.) - .5) * .022 + sway;
		x = r * 11.;
		ed = ss(1.1, .2, r) * ss(-.02, .2, r);
	} else if (C == 2) {
		w = warp(q * 2.2, q * 2.2);
		r = 9.;
		for (float i = 0.; i < 5.; i++) {
			vec2 eye = vec2((i - 2.) * .37 + (h2(vec2(i, s[0] * 90.)) - .5) * .2, (h2(vec2(i + 7., s[1] * 90.)) - .5) * .78);
			r = join(r, length(p - eye + w * .3) * mix(.8, 1.9, h2(vec2(i + 3., s[4] * 90.))), .1);
		}
		r += (fb(q * 6. + w * 3.) - .5) * .03 + sway;
		x = r * 11.;
		ed = ss(.95, .12, r);
		cr = ss(.075, .05, r);
	} else if (C == 3) {
		q = rot((s[0] - .5) * 1.1 + .35 * SIDE) * p;
		w = warp(q * vec2(1.1, 1.7), q * 1.6);
		r = .52 - q.y * .62 + w.x * .52 + (fb(q * vec2(3., 7.) + w * 3.) - .5) * .03 + sway;
		x = r * 13.;
		ed = ss(1.12, .3, r + ss(.2, -.9, p.x * SIDE) * .5);
	} else {
		q = p - vec2(.18 * SIDE + (s[0] - .5) * .2, (s[1] - .5) * .16);
		w = warp(q * 1.7, q * 1.7);
		r = length((q + w * .5) * vec2(.72, 1.)) + (fb(q * 5. + w * 3.) - .5) * .03 + sway;
		x = (r - .3) * 15.;
		ed = ss(.95, .36, r);
		cr = ss(.305, .295, r);
	}
	float bd = no(vec2(x * 1.5, s[5] * 90.));
	float mid = no(vec2(x * 6., s[5] * 90. + 7.));
	float fine = no(vec2(x * 26., 3.));
	// Bands thinner than a pixel would shimmer, so they blend into one tone.
	if (C > 0) fine = mix(fine, .5, ss(.35, 1., fwidth(x) * 26.));
	float v = bd * .55 + mid * .32 + fine * .13;
	vec3 k = mix(a * .12, b * .34, ss(.28, .5, v));
	float lit = ss(.2, .75, ed);
	k = mix(k, mix(c, d, .12) * .54, ss(.53, .62, v) * lit);
	k = mix(k, d * .6, ss(.66, .76, v) * .75 * lit);
	if (C == 0 || C == 2) {
		float fc = stars(q * 120., .6, .2) * 2. + stars(q * 70. + 5., .5, .16) * 2.;
		k = mix(k, mix(a * .04, b * .14, fb(q * 14.)) + d * fc * .5, cr);
	}
	if (C == 0) k += deep(c, .6) * .05 * exp(-abs(r - .13) * 95.);
	if (C == 4) {
		if (cr > 0.) k = mix(k, geode(q, r), cr);
		ed = mix(ed, 1., cr);
		k *= 1. - .6 * exp(-max(r - .3, 0.) * 60.) * (1. - cr);
	}
	k *= .1 + .9 * ed * ed;
	k *= .9 + .2 * fb(p * 3. + 3.);
	return k + a * .04;
}
`,
}
