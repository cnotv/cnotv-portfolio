export const FLOW_VERTEX_SHADER = `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

/**
 * Streamlines of a slow current. The current is a level field bent by drifting noise, and a line
 * runs wherever that field crosses a whole number, so lines bunch up and part but never cross, as
 * they do in water. A soft light glides along each line at its own pace.
 */
export const FLOW_FRAGMENT_SHADER = `
uniform float seconds;
uniform float scroll;
uniform float startsAt;
uniform float fadeLength;
uniform float pixelRatio;
uniform float height;
uniform float scale;
uniform float lineCount;
uniform vec3 colors[COLOR_COUNT];

float hash(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 point) {
  vec2 cell = floor(point);
  vec2 local = fract(point);
  vec2 blend = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), blend.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), blend.x),
    blend.y
  );
}

float swell(vec2 point) {
  return noise(point) * 0.7 + noise(point * 2.1 + 4.7) * 0.3;
}

void main() {
  vec2 onScreen = vec2(gl_FragCoord.x / pixelRatio, height - gl_FragCoord.y / pixelRatio);
  vec2 point = vec2(onScreen.x * 0.5, onScreen.y + scroll * 0.3) / scale;

  vec2 bend = vec2(swell(point + seconds * 0.02), swell(point + vec2(5.2, 1.3 - seconds * 0.015)));
  float current = point.y * 0.55 + swell(point + bend * 1.4 - vec2(seconds * 0.025, 0.0));

  float level = current * lineCount;
  float distanceToLine = abs(fract(level) - 0.5) / fwidth(level) / pixelRatio;
  float line = 1.0 - smoothstep(0.3, 1.3, distanceToLine);

  float lane = floor(level);
  float pace = 0.05 + hash(vec2(lane, 3.0)) * 0.05;
  float glide = smoothstep(0.35, 0.8, noise(vec2(point.x * 1.6 - seconds * pace, lane * 7.3)));

  vec3 color = colors[int(hash(vec2(lane, 11.0)) * float(COLOR_COUNT))];

  float fade = smoothstep(startsAt, startsAt + fadeLength, onScreen.y + scroll);
  gl_FragColor = vec4(color, line * mix(0.2, 0.85, glide) * fade);
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}`
