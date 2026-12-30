/** The stars and glowing colours that the night sky styles share. */
export const NIGHT_SKY_SHADER = /* glsl */ `
// Mostly faint pinpoints. The few bright ones glow and show their own colour.
vec3 starField(vec2 p, float cells, float density, float bright) {
	vec2 q = p * cells, g = floor(q - .5);
	float px = cells / min(R.y, 1400.);
	vec3 sum = vec3(0);
	for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
		vec2 i = g + vec2(x, y);
		// Fades out where stars thin, so none is cut in half.
		float shown = min((density - h2(i + 3.1)) * 12., 1.);
		if (shown <= 0.) continue;
		float away = length(q - i - vec2(h2(i + 7.7), h2(i + 1.3)));
		if (away > .5) continue;
		float r = away / px, power = min(.02 / (1.002 - h2(i + 9.2)), 7.) * bright;
		// Only bright stars reach further than a few pixels.
		if (r > 2.8 && power < 1.07) continue;
		float heat = h2(i + 5.5);
		power *= 1. + .12 * sin(T * .6 + heat * 90.);
		float size = .62 + .26 * log2(1. + power);
		vec3 tint = heat < .5 ? mix(vec3(1., .78, .6), vec3(1., .95, .9), heat * 2.) : mix(vec3(.92, .95, 1.), vec3(.68, .8, 1.), heat * 2. - 1.);
		float core = exp(-r * r / (size * size)) * min(power, 2.4);
		float glow = max(power - 1.2, 0.) * .02 / (1. + r * r * .05) * (1. - away * 2.) * (1. - away * 2.);
		sum += (mix(tint, vec3(1), .5) * core + tint * glow) * shown;
	}
	// Stars never shrink below a pixel, so a small picture needs them fainter.
	return sum * pow(min(R.y / 900., 1.), 2.6);
}

// How the day's colours glow in the dark.
struct Night {
	vec3 body, light, pale, smoke, own;
	float green, black;
};

Night night() {
	Night n;
	n.own = b / max(max(b.r, b.g), b.b);
	// Gold mixed into green turns to moss, so green is lit by jade and pearl.
	n.green = ss(1.2, 2., a.g / max(a.r, 1e-4)) * ss(.4, .55, a.g / a.b);
	n.light = mix(c, dot(c, vec3(.3, .5, .2)) * mix(vec3(1), n.own, .55), n.green * .9);
	n.pale = mix(d, dot(d, vec3(.3, .5, .2)) * mix(vec3(1), n.own, .22), n.green * .65);
	n.body = mix(deep(mix(b, n.light, .3), 1.1), deep(b, .1) * 2., n.green);
	// Dim gold over black is only brown, so on black marble it should shine where
	// it is bright and give way to this cool smoke elsewhere.
	n.black = ss(.25, .4, min(min(a.r, a.g), a.b) / max(max(a.r, a.g), a.b));
	n.smoke = b * vec3(.9, 1.25, 2.);
	return n;
}
`
