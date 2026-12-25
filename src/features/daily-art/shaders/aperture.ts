export const APERTURE_SHADER = /* glsl */ `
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

vec3 draw(vec2 p, vec2 u) {
	float br = .5 + .5 * sin(T * .1);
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
`
