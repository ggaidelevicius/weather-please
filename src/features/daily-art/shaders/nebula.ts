export const NEBULA_SHADER = /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	p = rot((s[0] - .5) * 2.) * (p - vec2(.25, 0));
	float t = T * .004;
	vec2 q = vec2(fb(p * 1.3 + s[1] * 40. + t), fb(p * 1.3 + s[2] * 40. - t));
	float f = fb(p * 1.7 + q * 2.4 + s[3] * 30.);
	float g = fb(p * 3.2 + q * 3.6 + s[4] * 30.);
	float band = exp(-pow(abs(p.y * (1.5 + s[5]) + (q.x - .5) * .9), 1.6) * 3.2) * ss(1.3, .1, abs(p.x));
	vec3 k = a * .1;
	k += b * band * pow(f, 1.6) * .85;
	k += deep(c, .55) * band * pow(max(g * f * 1.75, 0.), 3.4) * 1.1;
	k += d * band * pow(max(f * g * 1.72, 0.), 7.) * .5;
	float dust = ss(.46, .72, fb(p * 2.4 + q * 2.8 + s[6] * 50. + 4.));
	k *= 1. - dust * .82 * band;
	k += vec3(.85, .9, 1.) * (stars(p * 60., .4, .065) * .45 + stars(p * 26. + 9., .35, .036) * (1. - dust * .6));
	return k;
}
`
