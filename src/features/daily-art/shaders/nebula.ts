import type { StyleShader } from './style-shader'

import { NIGHT_SKY_SHADER } from './night-sky'
import { getSoftSize } from './style-shader'

// Compositions: 0 is a drifting band, 1 a pillar, 2 a ring, 3 a dark cloud in front
// of the glow, and 4 a close-up.
export const NEBULA_SHADER: StyleShader = {
	fragment: /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	vec2 q = turn(p), sky = C == 0 ? q : p;
	vec4 gas = soft();
	vec3 k = gas.rgb;
	float thick = gas.a;
	float crowd = .3 + 1.4 * ss(.38, .66, f3(q * 1.9 + s[2] * 20.));
	k += starField(sky, 150., .5 * crowd, .75) * exp(-thick * 1.8);
	k += starField(sky + 3.7, 42., .3 * crowd, .8) * exp(-thick * 1.4);
	k += starField(sky + 8.1, 4., .3, 3.2) * exp(-thick * .3);
	return k;
}
`,
	// The gas is soft all over. Its last channel is how much it hides the stars.
	layer: {
		fragment: /* glsl */ `
vec4 fill() {
	vec2 p = turn(place());
	float t = T * (C == 4 ? .0014 : .003);
	vec2 q = vec2(fb(p * 1.3 + s[1] * 40. + t), fb(p * 1.3 + s[2] * 40. - t));
	float f = fb(p * 1.7 + q * 2.4 + s[3] * 30.);
	vec2 gp = p * 3.2 + q * 3.6 + s[4] * 30.;
	float g = fb(gp);
	float slope = 1.5 + s[5];
	float band = exp(-pow(abs(p.y * slope + (q.x - .5) * .9), 1.6) * 3.2) * ss(1.3, .1, abs(p.x));

	// The gas is lit from one bright heart, so it has a near side and a far side.
	vec2 away = p - vec2((s[6] - .5) * .5, (.5 - q.x) * .9 / slope);
	if (C == 1) {
		slope = 3. + p.x * 1.6;
		band = exp(-pow(abs(p.y * slope + (q.x - .5) * 1.1), 1.7) * 2.6);
		away = p - vec2((s[4] - .5) * .5, (.5 - q.x) * 1.1 / slope);
	}
	if (C == 2) {
		vec2 z = p * vec2(.86, 1.) + (q - .5) * .32;
		float l = length(z);
		band = exp(-pow(abs(l - .33) * 6.2, 1.6)) + .1 * ss(.4, .1, l);
		away = (z - rot(s[6] * 40.) * vec2(.33, 0)) * .8;
	}
	vec2 middle = vec2((s[4] - .5) * .6, (s[5] - .5) * .3);
	if (C == 3) {
		band = .62 + .3 * ss(.3, .7, q.y);
		away = (p - middle) * vec2(.5, .75);
	}
	float near = exp(-dot(away, away) * (C == 2 ? 3.4 : C == 4 ? 9. : 5.));
	float lit = clamp(.5 + (g - fb(gp - normalize(away + 1e-4) * .22)) * 3.4, 0., 1.);
	float gas = max(f * g * 1.75 + near * .1, 0.);
	float thread = pow(1. - abs(2. * f3(p * 5.5 + q * 5.2 + s[1] * 9.) - 1.), 5.);
	float dn = fb(p * 2.4 + q * 2.8 + s[6] * 50. + 4.) + (f3(p * 9. + q * 4.) - .5) * .14;
	float dust = ss(.4, .68, dn);
	if (C == 3) {
		vec2 z = p - middle - rot(s[6] * 6.283) * vec2(.12, 0);
		float mass = length(z * vec2(1.15, 1.)) + (dn - .5) * 1.5 + (q.y - .5) * .5;
		dust = max(dust * .5, ss(.4, .22, mass));
	}

	Night n = night();
	float glow = pow(gas, 4.) * near * (.1 + 1.7 * lit) * 1.7;
	float gold = mix(1., ss(.02, .13, glow), n.black);
	vec3 body = mix(n.body, n.smoke * (1. - gold), n.black);

	vec3 k = a * (.05 + .13 * ss(.2, .85, f));
	k += deep(b, .25) * band * f * f * (.25 + .9 * lit) * (.45 + .9 * near);
	k += body * band * pow(gas, 3.) * (.2 + 1.5 * lit) * (.2 + 1.5 * near);
	k += deep(n.light, .7 + n.black * .25) * band * glow * gold * (1. + n.black * .5);
	k += mix(body, deep(n.light, .6), near * gold) * thread * band * ss(.3, .65, f) * (.12 + near * .8) * .5;
	k += n.pale * near * near * band * pow(gas, 5.) * lit * 2.4;

	// Dust takes the ground's colour last, so shade stays rich instead of grey.
	float shade = dust * (.35 + .65 * band) * 2.6;
	k *= exp(-shade * mix(vec3(1), 1.6 - n.own, .45 - n.green * .3));

	// Keeps the heart gentle enough to sit behind text.
	k /= 1. + dot(k, vec3(.2126, .7152, .0722)) * 1.5;

	float thick = dust * 2.4 + band * f * 1.3;
	return vec4(k, thick);
}
`,
		getSize: getSoftSize,
	},
	shared: /* glsl */ `${NIGHT_SKY_SHADER}
// Turns the picture to suit the composition.
vec2 turn(vec2 p) {
	if (C == 0) p = rot((s[0] - .5) * 2.) * (p - vec2(.25, 0));
	if (C == 1) p = rot(1.571 + (s[0] - .5) * .5) * (p - vec2(.22 * SIDE, 0));
	if (C == 2) p -= vec2((s[0] - .5) * .4, 0);
	if (C == 3) p = rot(SIDE * (.35 + s[0] * .4)) * p;
	if (C == 4) p = rot(s[0] * 6.) * (p - vec2(.2 * SIDE, 0)) * .46;
	return p;
}
`,
}
