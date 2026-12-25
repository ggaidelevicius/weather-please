export const SILK_SHADER = /* glsl */ `
float ht(vec2 p) {
	float t = T * .005;
	p = rot(-.35 - s[0] * .75) * p;
	float w = f3(p * vec2(.55, .4) + s[1] * 40. + t) * 2.6 + f3(p * vec2(1.1, .5) + s[2] * 40. - t) * .9;
	float x = p.x * (1.5 + s[3] * .7) + w;
	return .5 + .5 * sin(x * 3.1) * .62 + .19 * sin(x * 7.3 + w * 2.) + .035 * sin(x * 17. + w * 3.);
}

vec3 draw(vec2 p, vec2 u) {
	vec2 e = vec2(.004, 0);
	float h = ht(p), gx = (ht(p + e.xy) - h) / e.x, gy = (ht(p + e.yx) - h) / e.x;
	vec3 n = normalize(vec3(-gx, -gy, 3.4));
	vec3 l = normalize(vec3(.75, .5, .6));
	float df = max(dot(n, l), 0.), sp = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 34.);
	float w = ss(-.8, .95, p.x + p.y * .3);
	vec3 k = mix(a * .12, b * .62, pow(df, 1.6));
	k = mix(k, deep(c, .4) * .85, pow(df, 9.) * .65);
	return k * (.16 + .84 * w) * (.55 + .45 * h) + d * sp * .16 * w;
}
`
