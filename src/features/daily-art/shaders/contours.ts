import type { StyleShader } from './style-shader'

// Compositions: 0 is open country, 1 a single summit, 2 a close-up with bold
// lines, 3 lines that flow side by side, and 4 islands in still water.
export const CONTOURS_SHADER: StyleShader = {
	fragment: /* glsl */ `
#define SEA .42

float ld(vec2 p) {
	float zoom = C == 2 ? .36 : C == 4 ? 1.7 : 1.;
	float t = T * .002 * min(zoom, 1.);
	vec2 o = p * zoom + s[0] * 60.;
	if (C == 1) {
		vec2 z = p - vec2(.3 * SIDE, (s[2] - .5) * .3);
		return .2 + .72 * exp(-dot(z, z) * 1.5) + (f3(o * 1.5 + t) - .5) * .34;
	}
	if (C == 3) {
		vec2 z = rot((s[2] - .5) * 2.2) * p;
		float g = .55 + z.y * .5 + (no(z * vec2(.8, .5) + s[0] * 60.) - .5) * .5 + (no(z * vec2(1.3, .9) + s[3] * 60.) - .5) * .14;
		// Gathers the lines into bundles. Wavy lines at even distances seem to ripple,
		// even when nothing moves.
		return g + .029 * sin(g * 24. + s[1] * 6.283 + (no(z * vec2(.9, .4) + s[4] * 60.) - .5) * 3.);
	}
	vec2 q = vec2(f3(o * .8 + t), f3(o * .8 + 9. - t));
	float h = f3(o * 1.15 + q * 1.1);
	// Land and water take turns, so neither ever fills the screen.
	if (C == 4) h += .22 * sin(p.x * 5. + s[2] * 6.283) * sin(p.y * 5.5 + s[3] * 6.283);
	return h;
}

// The light that travels along the side-by-side lines, which hold still. They all
// brighten together, because separate lights would make them seem to ripple.
float gleam(vec2 p) {
	vec2 z = rot((s[2] - .5) * 2.2) * p;
	float run = z.x + z.y * .4 + (no(z * 1.3 + s[4] * 50.) - .5) * .5;
	return mix(.5, 2.3, pow(.5 + .5 * cos((run - (T - 60.) * .028) * 4.6 + s[5] * 6.283), 3.));
}

vec3 draw(vec2 p, vec2 u) {
	float h = ld(p);
	vec2 e = vec2(.005, 0);
	vec2 g = vec2(ld(p + e.xy) - h, ld(p + e.yx) - h) / e.x;
	float gm = length(g) + .0001;
	float n = C == 1 ? 34. : C == 2 ? 54. : C == 3 ? 30. : (26. + s[1] * 10.) * (C == 4 ? .72 : 1.);
	float v = h * n;
	float px = (C == 2 ? 1.8 : 1.) / R.y;
	float ds = abs(fract(v + .5) - .5) / (gm * n);
	float mj = step(mod(floor(v + .5), 5.), .5);
	// Flat ground gets no lines, which would spread into blots.
	float flat0 = C == 0 ? .02 : 0., flat1 = C == 2 ? .06 : .2;
	float ln = ss(px * mix(.95, 1.45, mj), px * .2, ds) * ss(flat0, flat1, gm);
	float lit = .5 + .5 * dot(normalize(vec3(-g * (C == 2 ? 1.5 : .55), 1.)), normalize(vec3(.6, .6, .5)));
	float w = ss(-.85, .75, (C == 0 ? p.x : p.x * SIDE) + p.y * .3);
	if (C == 1) w = .5 + .5 * w;
	if (C == 4) {
		float land = ss(SEA - .004, SEA + .004, h), shore = abs(h - SEA) / gm;
		ln = max(ln * land, ss(px * 1.8, px * .4, shore));
		mj = max(mj, step(shore, px * 3.));
		h = mix(.3 + (h - .3) * .3, .42 + (h - SEA) * 2.2, land);
		w = 1.;
	}
	vec3 k = mix(a * .12, b * .26, ss(.3, .75, h) * w) * (.45 + .75 * lit);
	vec3 lc = mix(b, c, ss(.32, .62, h));
	lc = mix(lc, d, ss(.6, .82, h) * .7);
	float shine = C == 3 ? gleam(p) : 1.;
	k *= .8 * (.75 + .25 * shine);
	k += lc * ln * shine * mix(.2, .62, mj) * (.16 + .84 * w) * (.4 + .8 * lit);
	return k;
}
`,
}
