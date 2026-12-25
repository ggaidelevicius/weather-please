export const CURRENTS_SHADER = /* glsl */ `
vec2 fl(vec2 p) {
	float an = (f3(p * (.75 + s[0] * .5) + s[1] * 40.) * 2.2 + s[2] * 2.) * PI;
	return vec2(cos(an), sin(an));
}

vec3 draw(vec2 p, vec2 u) {
	float v = no(p * 150. + 3.), w = 1.;
	for (float g = -1.; g < 2.; g += 2.) {
		vec2 q = p, m = fl(p);
		for (int i = 1; i < 34; i++) {
			if (i % 3 == 0) m = fl(q);
			q += g * m * .0045;
			float k = 1. - float(i) / 34.;
			v += no(q * 150. + 3.) * k;
			w += k;
		}
	}
	v = ss(.5, .74, v / w);
	float f = f3(p * (.75 + s[0] * .5) + s[1] * 40.);
	float gl = .5 + .5 * sin(f * 14. - T * .16);
	float lane = ss(.36, .74, f3(p * 1.05 + s[3] * 60.));
	float m = ss(-.75, .75, p.x + (s[4] - .5) * .6 * p.y);
	vec3 cc = mix(b, deep(c, .45), ss(.32, .55, f));
	cc = mix(cc, d, ss(.6, .8, f) * .4);
	return a * .1 + b * .09 * lane * m + cc * v * (.05 + .5 * lane) * (.7 + .3 * gl) * (.1 + .9 * m);
}
`
