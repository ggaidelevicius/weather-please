export const AGATE_SHADER = /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	vec2 cn = vec2(.44 + (s[0] - .5) * .3, -.05 + (s[1] - .5) * .3);
	vec2 q = p - cn;
	vec2 w = vec2(f3(q * 1.9 + s[2] * 40.), f3(q * 1.9 + s[3] * 40.)) - .5;
	float r = length((q + w * .62) * vec2(.8 + s[4] * .3, 1.)) + (fb(q * 5. + w * 3.) - .5) * .035;
	r += sin(T * .05) * .003;
	float x = r * 9.;
	float bd = no(vec2(x * 1.5, s[5] * 90.));
	float mid = no(vec2(x * 6., s[5] * 90. + 7.));
	float fine = no(vec2(x * 26., 3.));
	float v = bd * .55 + mid * .32 + fine * .13;
	vec3 k = mix(a * .12, b * .34, ss(.28, .5, v));
	float ed = ss(1.25, .28, r), lit = ss(.2, .75, ed);
	k = mix(k, mix(c, d, .12) * .54, ss(.53, .62, v) * lit);
	k = mix(k, d * .6, ss(.66, .76, v) * .75 * lit);
	float cr = ss(.13, .08, r);
	float fc = stars(q * 120., .6, .2) * 2. + stars(q * 70. + 5., .5, .16) * 2.;
	k = mix(k, mix(a * .04, b * .14, fb(q * 14.)) + d * fc * .5, cr);
	k += deep(c, .6) * .05 * exp(-abs(r - .13) * 95.);
	k *= .1 + .9 * ed * ed;
	k *= .9 + .2 * fb(p * 3. + 3.);
	return k + a * .04;
}
`
