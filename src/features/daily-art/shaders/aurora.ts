import { NIGHT_SKY_SHADER } from './night-sky'

export const AURORA_SHADER = /* glsl */ `${NIGHT_SKY_SHADER}
vec3 draw(vec2 p, vec2 u) {
	Night n = night();
	float t = T * .008, veil = 0., haze = 0.;
	// Looks up at curtains that hang in space. Each step samples them higher up.
	vec3 ray = vec3(p.x, p.y * .878 + .551, 1.01 - p.y * .479);
	vec2 ground = rot((s[4] - .5) * .9) * (ray.xz / max(ray.y, .1));
	// Hides the gaps between steps, differently in each pass of a preview.
	float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))) + J.x);
	vec3 sum = vec3(0), hem = deep(n.light, .6) * 1.15, body = mix(mix(n.body, b * 1.6, .3), n.smoke * 1.3, n.black);
	const float STEPS = 34.;
	for (float i = 0.; i < STEPS; i++) {
		float h = (i + grain) / STEPS;
		float lift = h * h;
		vec2 at = ground * (1. + lift * .9);
		vec2 q = at * vec2(.85, .42) + s1.xy * 40.;
		float wave = no(q + vec2(t, 0)) - .5;
		float curl = no(q * 2.3 + wave * 2. + vec2(9., t * 1.6)) - .5;
		float depth = at.y + wave * 1.15 + curl * .46 + (s[2] - .5) * .3;
		// Three curtains, one behind another.
		float which = step(1.9, depth) + step(3., depth);
		float gap = depth - (which < .5 ? 1.45 : which < 1.5 ? 2.35 : 3.8);
		float width = .006 + .012 * depth;
		float sheet = exp(-gap * gap / (width * width));
		haze += exp(-gap * gap * 7. - lift * 5.);
		if (sheet < .01) continue;
		float along = at.x + curl * .8;
		float rays = .16 + 1.35 * no(vec2(along * 11. + which * 7., t * 5.)) * (.5 + no(vec2(along * 34., which * 5. + t * 8.)));
		float part = ss(.28, .72, no(vec2(along * .8 + s[3] * 30. + which * 11., t * 1.5)));
		float tall = .35 + 1.4 * no(vec2(along * 2.2 + which * 3., t * 2. + 40.));
		float rise = lift / tall;
		float power = sheet * rays * part * exp(-rise * 4.6) * ss(1., .6, h) * ss(-.004, .016, lift) * (h * 2.5 + .02) * (1.1 - which * .22);
		vec3 tone = mix(hem, body, ss(-.02, .07, rise));
		tone = mix(tone, b * .85, ss(.1, .45, rise));
		sum += tone * power;
		veil += power;
	}
	vec3 k = a * mix(.1, .035, ss(-.5, .4, p.y));
	k += sum + b * haze * .0065;
	k += n.pale * pow(dot(k, vec3(.3, .5, .2)), 2.) * .5;
	k /= 1. + dot(k, vec3(.2126, .7152, .0722)) * 1.2;

	float crowd = .2 + 1.4 * ss(.38, .66, f3(p * 1.7 + s[0] * 20.));
	k += starField(p, 150., .45 * crowd, .7) * exp(-veil * .7);
	k += starField(p + 3.7, 42., .28 * crowd, .8) * exp(-veil * .5);
	k += starField(p + 8.1, 4., .25, 3.) * exp(-veil * .18);
	return k;
}
`
