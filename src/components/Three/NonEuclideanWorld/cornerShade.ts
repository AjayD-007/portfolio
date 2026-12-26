import * as THREE from "three";
import { CORRIDOR } from "@/config/corridor";

const { L, W, H } = CORRIDOR.geometry;

const SIDE = (W / 2).toFixed(3); // left wall at -SIDE, right wall at +SIDE
const CORNER_Z = (-L - (L - 4)).toFixed(3); // right wall ends here and the hall turns
const BACK_Z = (-2 * L).toFixed(3); // end wall
const HEIGHT = H.toFixed(3);

/**
 * Soft shadow where walls and ceiling meet. Spread onto plaster walls and
 * ceilings. Worked out from world position, so it needs no textures and stays
 * seamless while the segments loop.
 */
export const cornerShade = {
  onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vShadePos;\nvarying vec3 vShadeNormal;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vShadePos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vShadeNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vShadePos;\nvarying vec3 vShadeNormal;")
      .replace(
        "#include <opaque_fragment>",
        `{
          vec3 n = abs(vShadeNormal);
          float shade = 1.0;
          if (n.y < 0.5) {
            shade *= mix(0.55, 1.0, smoothstep(0.0, 0.7, vShadePos.y));
            shade *= mix(0.65, 1.0, smoothstep(0.0, 0.55, ${HEIGHT} - vShadePos.y));
            // Vertical corners at the end of the hall
            float corner = n.x > 0.5 ? vShadePos.z - (${BACK_Z}) : vShadePos.x + ${SIDE};
            shade *= mix(0.65, 1.0, smoothstep(0.0, 0.6, corner));
          } else {
            // Ceiling, following the same L shape as the floor
            float d = min(vShadePos.x + ${SIDE}, vShadePos.z - (${BACK_Z}));
            d = min(d, max(${SIDE} - vShadePos.x, ${CORNER_Z} - vShadePos.z));
            shade *= mix(0.65, 1.0, smoothstep(0.0, 0.6, d));
          }
          outgoingLight *= shade;
        }
        #include <opaque_fragment>`
      );
  },
};
