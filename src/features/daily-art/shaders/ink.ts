export const INK_SHADER = /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	vec2 cn = vec2(.42 + (s[0] - .5) * .25, .1 - s[1] * .1);
	vec2 q = rot((s[5] - .5) * 1.6) * (p - cn);
	float t = .24 + T * .004;
	vec2 w1 = vec2(fb(q * 1.5 + s[2] * 40. + vec2(0, t)), fb(q * 1.5 + s[3] * 40. - vec2(t, 0))) - .5;
	vec2 w2 = vec2(fb(q * 2.1 + w1 * 3.8 + 5. + t), fb(q * 2.1 + w1 * 3.8 + 19. - t)) - .5;
	vec2 z = q + w1 * .62 + w2 * .5;
	float r = length(z * vec2(1.15, .62));
	float den = ss(.6, .0, r);
	float f = fb(q * 1.6 + w2 * 4.6 + w1 * 2.);
	float sheet = 1. - abs(2. * f - 1.);
	float fine = 1. - abs(2. * fb(q * 3. + w2 * 7. + 8.) - 1.);
	float v = den * (.12 + .34 * pow(sheet, 2.5) + .2 * pow(fine, 4.) * den + .42 * den * f);
	vec3 k = mix(a * .07, a * .17, ss(-.8, .8, p.x));
	k += mix(b, deep(c, .55 * (1. - den)), ss(.36, .64, f)) * v * 1.02;
	k += d * pow(sheet, 9.) * den * den * .07;
	return k;
}
`
