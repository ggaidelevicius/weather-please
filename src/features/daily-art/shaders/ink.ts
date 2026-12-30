import type { StyleShader } from './style-shader'

import { getSoftSize } from './style-shader'

// Compositions: 0 is a cloud of ink, 1 a plume that falls from the top, 2 a ribbon
// across the screen, 3 two inks that meet, and 4 marbling from edge to edge.
export const INK_SHADER: StyleShader = {
	fragment: /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	float down = .5 - p.y, loose = C == 1 ? .35 + .95 * ss(0., .75, down) : 1.;
	vec4 swirl = soft();
	vec2 q = turn(p), w1 = swirl.xy, w2 = swirl.zw;
	vec2 z = q + (w1 * .62 + w2 * .5) * loose;
	float f = fb(q * 1.6 + w2 * 4.6 + w1 * 2.);
	float den, light = ss(.36, .64, f);
	if (C == 0) den = ss(.6, .0, length(z * vec2(1.15, .62)));
	if (C == 1) {
		float width = .06 + .26 * pow(ss(.25, .9, down), 1.6);
		den = exp(-z.x * z.x / (width * width)) * ss(1.05, .7, down + w2.x * .5);
	}
	if (C == 2) {
		float line = (z.y + .13 * sin(z.x * 3. + s[1] * 6.283)) / (.13 + .07 * sin(z.x * 2.1 + s[4] * 6.));
		den = exp(-line * line);
	}
	if (C == 3) {
		vec2 at = vec2(.66 * SIDE, -.3);
		float r1 = length((z + at) * vec2(.8, .9)), r2 = length((z - at) * vec2(.8, .9));
		den = pow(min(ss(.66, .0, r1) + ss(.66, .0, r2), 1.), 1.35);
		// Each ink keeps its own colour, because the two mixed would be mud.
		light = mix(light * .03, .86 + .14 * light, ss(-.12, .12, r1 - r2 + w2.y * .5));
	}
	if (C == 4) {
		den = .08 + .84 * pow(ss(-.95, .75, p.x * SIDE + w1.x * 2.2 + p.y * .4), 1.3);
		light = ss(.5, .68, f);
	}
	float sheet = 1. - abs(2. * f - 1.);
	float fine = 1. - abs(2. * fb(q * 3. + w2 * 7. + 8.) - 1.);
	float v = den * (.12 + .34 * pow(sheet, 2.5) + .2 * pow(fine, 4.) * den + .42 * den * f);
	vec3 k = mix(a * .07, a * .17, ss(-.8, .8, C == 0 ? p.x : p.x * SIDE));
	k += mix(b, deep(c, .55 * (1. - den)), light) * v * (C == 4 ? .92 : 1.02);
	k += d * pow(sheet, 9.) * den * den * .07;
	return k;
}
`,
	// The two swirls that carry the ink are soft. Its fine creases are not.
	layer: {
		fragment: /* glsl */ `
vec4 fill() {
	float t = FLOW;
	vec2 q = turn(place());
	vec2 w1 = vec2(fb(q * 1.5 + s[2] * 40. + vec2(0, t)), fb(q * 1.5 + s[3] * 40. - vec2(t, 0))) - .5;
	vec2 w2 = vec2(fb(q * 2.1 + w1 * 3.8 + 5. + t), fb(q * 2.1 + w1 * 3.8 + 19. - t)) - .5;
	return vec4(w1, w2);
}
`,
		getSize: getSoftSize,
	},
	shared: /* glsl */ `
#define FLOW (.24 + T * (C == 4 ? .0024 : .004))

// Turns and stretches the picture to suit the composition.
vec2 turn(vec2 p) {
	if (C == 0) return rot((s[5] - .5) * 1.6) * (p - vec2(.42 + (s[0] - .5) * .25, .1 - s[1] * .1));
	if (C == 1) return (p - vec2((s[0] - .5) * .9, 0)) * vec2(1.35, .85);
	if (C == 2) return rot((s[0] - .5) * 1.3) * p * 1.05;
	return C == 4 ? p * .6 : p;
}
`,
}
