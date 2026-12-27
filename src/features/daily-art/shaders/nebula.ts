import { NIGHT_SKY_SHADER } from './night-sky'

export const NEBULA_SHADER = /* glsl */ `${NIGHT_SKY_SHADER}
vec3 draw(vec2 p, vec2 u) {
	p = rot((s[0] - .5) * 2.) * (p - vec2(.25, 0));
	float t = T * .003;
	vec2 q = vec2(fb(p * 1.3 + s[1] * 40. + t), fb(p * 1.3 + s[2] * 40. - t));
	float f = fb(p * 1.7 + q * 2.4 + s[3] * 30.);
	vec2 gp = p * 3.2 + q * 3.6 + s[4] * 30.;
	float g = fb(gp);
	float slope = 1.5 + s[5];
	float band = exp(-pow(abs(p.y * slope + (q.x - .5) * .9), 1.6) * 3.2) * ss(1.3, .1, abs(p.x));

	// The gas is lit from one bright heart, so it has a near side and a far side.
	vec2 away = p - vec2((s[6] - .5) * .5, (.5 - q.x) * .9 / slope);
	float near = exp(-dot(away, away) * 5.);
	float lit = clamp(.5 + (g - fb(gp - normalize(away + 1e-4) * .22)) * 3.4, 0., 1.);
	float gas = max(f * g * 1.75 + near * .1, 0.);
	float thread = pow(1. - abs(2. * f3(p * 5.5 + q * 5.2 + s[1] * 9.) - 1.), 5.);
	float dn = fb(p * 2.4 + q * 2.8 + s[6] * 50. + 4.) + (f3(p * 9. + q * 4.) - .5) * .14;
	float dust = ss(.4, .68, dn);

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
	float crowd = .3 + 1.4 * ss(.38, .66, f3(p * 1.9 + s[2] * 20.));
	k += starField(p, 150., .5 * crowd, .75) * exp(-thick * 1.8);
	k += starField(p + 3.7, 42., .3 * crowd, .8) * exp(-thick * 1.4);
	k += starField(p + 8.1, 4., .3, 3.2) * exp(-thick * .3);
	return k;
}
`
