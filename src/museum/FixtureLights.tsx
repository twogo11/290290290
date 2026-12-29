import { AdditiveBlending } from "three";
import { frames } from "./gallery";

const lenses = new Float32Array(frames.flatMap(({ lamp }) => [lamp[0], lamp[1] - 0.018, lamp[2]]));

// Small photographic halation at the actual reflectors. Depth testing keeps
// the effect behind the architecture, without a full-screen bloom pass.
export default function FixtureLights() {
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[lenses, 3]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        vertexShader={`
          varying float intensity;
          void main() {
            vec4 view = modelViewMatrix * vec4(position,1.);
            gl_Position = projectionMatrix * view;
            float d = length(view.xyz);
            gl_PointSize = clamp(230. * projectionMatrix[1][1] / d, 16., 118.);
            intensity = exp(-.00125*d*d);
          }
        `}
        fragmentShader={`
          varying float intensity;
          void main() {
            vec2 p = gl_PointCoord - .5;
            float radius = dot(p,p);
            float aura = .092*exp(-18.*radius) + .29*exp(-150.*radius);
            float core = .55*exp(-510.*radius);
            gl_FragColor = vec4(vec3(1.,.82,.56)*(core+aura),intensity);
          }
        `}
      />
    </points>
  );
}
