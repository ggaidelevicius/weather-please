export const PAPER_SHADER = /* glsl */ `
float fd(vec2 p) {
	float t = T * .002;
	vec2 c0 = vec2(.5 + (s[0] - .5) * .5, -.1 + (s[1] - .5) * .5);
	return length((p - c0) * vec2(.72, 1.)) * .95 + (f3(p * (1.15 + s[2] * .5) + s[3] * 50. + t) - .5) * .75;
}

vec3 draw(vec2 p, vec2 u) {
	float f = fd(p), so = fd(p + vec2(.01, .016)), sf = fd(p + vec2(.034, .055));
	vec3 k = a * .035;
	const float N = 9.;
	for (float i = 0.; i < N; i++) {
		float th = 1.06 - i * .115;
		float z = i / (N - 1.);
		float on = ss(-.003, .003, f - th);
		k *= 1. - .55 * ss(th + .03, th - .03, so) * on;
		k *= 1. - .42 * ss(th + .1, th - .1, sf) * on;
		vec3 sc = z < .72 ? mix(a * .06, b * .34, z / .72) : mix(c, d, .22) * mix(.25, .44, (z - .72) / .28);
		sc *= .94 + .1 * no(gl_FragCoord.xy * .7);
		sc *= .72 + .55 * ss(-.7, .6, p.y + p.x * .5);
		vec3 rim = sc * (1. + .5 * exp(-max(th - f, 0.) * 260.));
		k = mix(k, rim, ed(th - f));
	}
	return k;
}
`
