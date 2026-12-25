export const AURORA_SHADER = /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	vec3 k = mix(a * .11, a * .05, u.y);
	k += vec3(.85, .9, 1.) * stars(p * 30. + s[0] * 30., .3, .035) * .6;
	for (float i = 0.; i < 3.; i++) {
		float t = T * .02 + i * 9.;
		float x = p.x + (f3(vec2(p.x * 1.1 + t * .3, t * .4 + s[1] * 30. + i * 5.)) - .5) * .75;
		float y0 = -.2 + i * .13 + (s[2] - .5) * .2 + (f3(vec2(x * 1.35 + s[3] * 40. + i * 13., t * .5)) - .5) * .62;
		float y = p.y - y0;
		float ray = .35 + .65 * no(vec2(x * 52. + i * 40., t * 1.4));
		ray *= .3 + .7 * no(vec2(x * 7. + i * 11., t * .8));
		float len = .1 + .2 * no(vec2(x * 3. + i * 21., t * .6));
		float v = ss(-.035, .02, y) * exp(-max(y, 0.) / len) * ray;
		float w = ss(-.9, .5, p.x + (s[4] - .5) * .5) * ss(1.25, .5, p.x) * (1. - i * .24);
		vec3 cc = mix(deep(c, .25), b, ss(.0, .3, y));
		cc = mix(d, cc, ss(-.01, .07, y));
		k += cc * v * w * .6;
	}
	return k;
}
`
