// Compositions: 0 is open water, 1 a whirlpool, 2 one long sweep, 3 a stream around
// stones, and 4 a spring that flows outwards.
export const CURRENTS_SHADER = /* glsl */ `
#define STEPS 64
#define STEP .0068

// The shape of the current, which changes very slowly.
float field(vec2 p) {
	return f3(p * (.75 + s[0] * .5) + s[1] * 40. + T * .001);
}

// The middle of the whirlpool or the spring.
vec2 hub() {
	return C == 1 ? vec2(.28 * SIDE, (s[3] - .5) * .25) : vec2(-.3 * SIDE, (s[3] - .5) * .3 - .1);
}

// The middle and the size of a stone. They alternate between high and low, so
// they never crowd one side of the stream.
vec3 stone(float i) {
	float x = (i - 1.) * .52 + (h2(vec2(i, s[0] * 90.)) - .5) * .2;
	float y = (mod(i, 2.) - .5) * SIDE * (.36 + .3 * h2(vec2(i + 5., s[1] * 90.)));
	return vec3(x, y, mix(.09, .17, h2(vec2(i + 2., s[4] * 90.))));
}

vec2 fl(vec2 p) {
	float lean = field(p) - .5, an = (field(p) * 1.9 + s[2] * 2.) * PI;
	if (C == 1 || C == 4) {
		vec2 z = p - hub();
		an = atan(z.y, z.x) + (C == 1 ? 1.87 * SIDE + lean * 1.1 : SIDE * (.25 + length(z) * .55) + lean * .9);
	}
	if (C == 2) an = (s[2] - .5) * 1.6 + lean * 1.5 + .55 * sin(p.x * 1.7 * SIDE + s[3] * 6.);
	if (C == 3) {
		// How water parts around round stones. The push stays below 1, so the
		// current never turns back, which would break the threads behind a stone.
		vec2 v = rot((s[2] - .5) * .5 + lean * .5) * vec2(1, 0);
		for (float i = 0.; i < 3.; i++) {
			vec3 o = stone(i);
			vec2 z = p - o.xy, m = z / max(length(z), 1e-4);
			float far = dot(z, z) / (o.z * o.z);
			v += .85 * far / (far * far + .35) * (vec2(1, 0) - 2. * m * m.x);
		}
		return normalize(v);
	}
	return vec2(cos(an), sin(an));
}

// The light that reaches this pixel from the cell at q, which is \`dist\` up the
// current. Each cell sends out one light at a time. It travels with the current,
// fades behind, and then another starts somewhere else in the cell. Both ends
// fade over a long way, so threads surface and dissolve instead of starting.
float trail(vec2 q, vec2 m, float dist, float pixel, float stride, float cell, float dens, float width, float speed, float tail, float life, float salt) {
	vec2 g = floor(q / cell + salt), f = fract(q / cell + salt);
	float clock = T / life + h2(g + 5.3) * 17., n = floor(clock), age = clock - n;
	if (h2(g + n * 3.7 + 1.9) > dens) return 0.;
	vec2 z = (f - .3 - .4 * vec2(h2(g + n * 1.3 + 8.1), h2(g + n * 2.9 + 4.4))) * cell;
	// Neighbouring steps share the light between them, so no trail looks beaded.
	float on = dot(z, m), near = 1. - abs(on) / stride;
	float run = dist + on, behind = age * life * speed - run;
	if (near <= 0. || behind < 0.) return 0.;
	// A trail squeezed thinner than a pixel grows fainter instead of dotted.
	float wide = length(vec2(width, pixel)), x = (z.x * m.y - z.y * m.x) / wide;
	x *= x;
	float ends = ss(0., .13, behind) * ss(0., .16, run);
	return width / wide * near * (exp(-x) + .16 * exp(-x * .12)) * ends * exp(-behind / tail) * (.3 + .7 * h2(g + n + 6.6)) * ss(1., .75, age);
}

// How much light is left where the current has spread it out, and how wide one
// pixel is across the current at q.
vec2 squeeze(vec2 q, vec2 m) {
	vec2 x = dFdx(q), y = dFdy(q);
	float area = abs(x.x * y.y - x.y * y.x) * R.y * R.y;
	return vec2(clamp(area * 1.6, 0., 1.), length(vec2(x.x * m.y - x.y * m.x, y.x * m.y - y.y * m.x)));
}

vec3 draw(vec2 p, vec2 u) {
	vec2 q = p, from = fl(p), to = from;
	float fine = 0., bold = 0.;
	vec2 w = vec2(1., 0.);
	float open = 1.;
	for (int i = 0; i < STEPS; i++) {
		if (i % 4 == 0) {
			from = to;
			to = fl(q - from * STEP * 4.);
			w = squeeze(q, from);
			// A stone stops the light that would have come through it.
			if (C == 3) for (float j = 0.; j < 3.; j++) {
				vec3 o = stone(j);
				open *= ss(.7, 1.15, length(q - o.xy) / o.z);
			}
		}
		// Turns evenly between the points it looks up, so no thread wobbles.
		vec2 m = mix(from, to, (float(i % 4) + .5) / 4.);
		float dist = float(i) * STEP, k = w.x * open * ss(1., .5, float(i) / float(STEPS));
		fine += trail(q, m, dist, w.y, STEP, .024, .2, .0011, .014, .15, 46., 0.) * k;
		if (i % 2 == 0) bold += trail(q, m, dist, w.y, STEP * 2., .05, .24, .0017, .02, .2, 42., 37.) * k;
		q -= m * STEP;
	}
	float side = C == 0 ? ss(-1., .6, p.x + (s[4] - .5) * .6 * p.y) : ss(-1.2, .5, p.x * SIDE + (s[4] - .5) * .6 * p.y);
	float lane = ss(.32, .66, f3(p * 1.05 + s[3] * 60.));
	if (C > 0) lane = .35 + .65 * lane;
	vec3 ground = a * .1 + b * .1 * lane * side;
	// No light where the current turns too tightly to draw.
	if (C == 1) lane *= ss(.02, .2, length(p - hub()));
	if (C == 3) for (float i = 0.; i < 3.; i++) {
		vec3 o = stone(i);
		lane *= ss(o.z * 1.2, o.z * 1.8, length(p - o.xy));
	}
	if (C == 4) lane *= ss(.1, .34, length(p - hub()));
	float v = (fine * .5 + bold * .95) * mix(.1, 1.35, lane * lane) * mix(.25, 1., side);
	if (C > 0) v *= ss(.02, .3, lane);
	// The light belongs to places in the current, not to single threads. Faint
	// light sinks into the ground's colour, because dim gold turns brown.
	float f = field(p);
	vec3 light = mix(b * 1.3, deep(c, .45), ss(.32, .55, f));
	light = mix(light, d, ss(.6, .8, f) * .4);
	return ground + v * mix(b * 1.5, light, ss(.03, .28, v));
}
`
