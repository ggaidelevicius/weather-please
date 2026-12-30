import type { StyleShader } from './style-shader'

// Compositions: 0 is a stack of layers, 1 a canyon cut down through them, 2 a
// diagonal sweep, 3 several small stacks, and 4 smooth arcs from a corner.
export const PAPER_SHADER: StyleShader = {
	fragment: /* glsl */ `
// The middle and the steepness of each small stack.
vec3 stacks[4];

float fd(vec2 p) {
	float t = T * .002;
	if (C == 0) {
		vec2 c0 = vec2(.5 + (s[0] - .5) * .5, -.1 + (s[1] - .5) * .5);
		return length((p - c0) * vec2(.72, 1.)) * .95 + (f3(p * (1.15 + s[2] * .5) + s[3] * 50. + t) - .5) * .75;
	}
	if (C == 1) return length((p - vec2((s[0] - .5) * .5, (s[1] - .5) * .2)) * vec2(.72, 1.15)) + (f3(p * 1.5 + s[3] * 50. + t) - .5) * .62;
	if (C == 2) {
		vec2 q = rot(.5 * SIDE + (s[0] - .5) * .5) * p;
		return .62 - q.x * SIDE * .78 + (f3(p * vec2(1.2, 1.5) + s[3] * 50. + t) - .5) * .72;
	}
	if (C == 3) {
		float r = 9.;
		for (int i = 0; i < 4; i++) r = join(r, length(p - stacks[i].xy) * stacks[i].z + .06, .16);
		return r + (f3(p * 1.7 + s[3] * 50. + t) - .5) * .85;
	}
	vec2 corner = vec2((.8 + s[0] * .15) * SIDE, s[2] < .5 ? -.55 : .55);
	return length(p - corner) * .72 + .016 * sin(T * .05) + (f3(p * .8 + s[3] * 50. + t) - .5) * .05;
}

// Lights one sheet, which is brightest along its cut edge.
vec3 sheet(vec3 tone, vec2 p, float inward) {
	tone *= .94 + .1 * no(gl_FragCoord.xy * .7);
	tone *= .72 + .55 * ss(-.7, .6, p.y + p.x * .5);
	return tone * (1. + (C == 1 ? .6 : .5) * exp(-max(inward, 0.) * 260.));
}

vec3 draw(vec2 p, vec2 u) {
	if (C == 3) for (int i = 0; i < 4; i++) {
		float n = float(i), up = mod(n + floor(s[2] * 2.), 2.) - .5;
		stacks[i] = vec3((n - 1.5) * .48 + (h2(vec2(n, s[0] * 90.)) - .5) * .24, up * (.3 + .3 * h2(vec2(n + 7., s[1] * 90.))), mix(1.5, 2.5, h2(vec2(n + 3., s[4] * 90.))));
	}
	float f = fd(p), so = fd(p + vec2(.01, .016)), sf = fd(p + vec2(.034, .055));
	const float N = 9.;
	vec3 k = C == 1 ? mix(c, d, .3) * .46 * (.8 + .3 * ss(-.4, .4, p.y)) * (.94 + .1 * no(gl_FragCoord.xy * .7)) : a * .035;
	for (float i = 0.; i < N; i++) {
		float z = i / (N - 1.);
		if (C == 1) {
			// Each sheet lies above the last, with a wider hole.
			float th = .13 + i * .1, on = ss(.003, -.003, f - th);
			k *= 1. - .6 * ss(th - .03, th + .03, so) * on;
			k *= 1. - .45 * ss(th - .1, th + .1, sf) * on;
			vec3 tone = z < .2 ? mix(c, d, .1) * mix(.36, .25, z / .2) : mix(b * .4, a * .09, (z - .2) / .8);
			k = mix(k, sheet(tone, p, f - th), ed(f - th));
		} else {
			float th = 1.06 - i * .115, on = ss(-.003, .003, f - th);
			k *= 1. - .55 * ss(th + .03, th - .03, so) * on;
			k *= 1. - .42 * ss(th + .1, th - .1, sf) * on;
			vec3 tone = z < .72 ? mix(a * .06, b * .34, z / .72) : mix(c, d, .22) * mix(.25, .44, (z - .72) / .28);
			k = mix(k, sheet(tone, p, th - f), ed(th - f));
		}
	}
	return k;
}
`,
}
