export const MARBLE_VERTEX_SHADER = `
varying vec3 vOnStone;
varying vec3 vFacing;
varying vec3 vFromCamera;

void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  vOnStone = position;
  vFacing = normalMatrix * normal;
  vFromCamera = seen.xyz;
  gl_Position = projectionMatrix * seen;
}`

/**
 * White marble. The veins are cut through the stone rather than painted on it, so they run on from
 * a face around its edge. The light stays with the viewer, so faces brighten and dim as it turns.
 */
export const MARBLE_FRAGMENT_SHADER = `
uniform float brightness;
uniform float veinStrength;
varying vec3 vOnStone;
varying vec3 vFacing;
varying vec3 vFromCamera;

float hash(vec3 point) {
  return fract(sin(dot(point, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float noise(vec3 point) {
  vec3 cell = floor(point);
  vec3 local = fract(point);
  vec3 blend = local * local * (3.0 - 2.0 * local);
  vec2 next = vec2(1.0, 0.0);
  vec4 near = vec4(hash(cell), hash(cell + next.xyy), hash(cell + next.yxy), hash(cell + next.xxy));
  vec4 far = vec4(
    hash(cell + next.yyx), hash(cell + next.xyx), hash(cell + next.yxx), hash(cell + next.xxx)
  );
  vec4 layer = mix(near, far, blend.z);
  return mix(mix(layer.x, layer.y, blend.x), mix(layer.z, layer.w, blend.x), blend.y);
}

float cloud(vec3 point) {
  return noise(point) * 0.6 + noise(point * 2.1 + 4.7) * 0.28 + noise(point * 4.3 + 1.9) * 0.12;
}

// Veins run diagonally through the block and wander where the stone was once squeezed
float vein(vec3 point, float sharpness) {
  float across = dot(point, vec3(6.0, -8.0, 5.0)) + cloud(point * 3.0) * 9.0;
  return pow(1.0 - abs(sin(across)), sharpness);
}

void main() {
  float patches = smoothstep(0.35, 0.7, cloud(vOnStone * 3.5 + 3.1));
  float veins = vein(vOnStone, 9.0) * patches + vein(vOnStone * 2.2 + 5.0, 14.0) * 0.35;
  veins += smoothstep(0.45, 0.8, cloud(vOnStone * 2.5 + 7.7)) * 0.25;
  vec3 stone = mix(vec3(1.0), vec3(0.5, 0.53, 0.56), min(1.0, veins) * veinStrength);

  vec3 facing = normalize(vFacing);
  vec3 toLight = normalize(vec3(0.35, 0.45, 0.85));
  // Stone lets light in, so its shaded side never goes dark
  float light = mix(0.2, 1.0, 0.5 + 0.5 * dot(facing, toLight));
  float polish = pow(max(0.0, dot(reflect(normalize(vFromCamera), facing), toLight)), 12.0) * 0.08;
  gl_FragColor = vec4((stone * light + polish) * brightness, 1.0);
  #include <colorspace_fragment>
}`
