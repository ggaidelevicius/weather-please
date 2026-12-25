export const CONTOURS_SHADER = /* glsl */ `
float ld(vec2 p) {
	p += s[0] * 60.;
	float t = T * .002;
	vec2 q = vec2(f3(p * .8 + t), f3(p * .8 + 9. - t));
	return f3(p * 1.15 + q * 1.1);
}

vec3 draw(vec2 p, vec2 u) {
	float h = ld(p);
	vec2 e = vec2(.005, 0);
	vec2 g = vec2(ld(p + e.xy) - h, ld(p + e.yx) - h) / e.x;
	float gm = length(g) + .0001;
	float n = 26. + s[1] * 10.;
	float v = h * n;
	float px = 1. / R.y;
	float ds = abs(fract(v + .5) - .5) / (gm * n);
	float mj = step(mod(floor(v + .5), 5.), .5);
	float ln = ss(px * mix(.95, 1.45, mj), px * .2, ds) * ss(.02, .2, gm);
	float lit = .5 + .5 * dot(normalize(vec3(-g * .55, 1.)), normalize(vec3(.6, .6, .5)));
	float w = ss(-.85, .75, p.x + p.y * .3);
	vec3 k = mix(a * .12, b * .26, ss(.3, .75, h) * w) * (.45 + .75 * lit);
	vec3 lc = mix(b, c, ss(.32, .62, h));
	lc = mix(lc, d, ss(.6, .82, h) * .7);
	k *= .8;
	k += lc * ln * mix(.2, .62, mj) * (.16 + .84 * w) * (.4 + .8 * lit);
	return k;
}
`
