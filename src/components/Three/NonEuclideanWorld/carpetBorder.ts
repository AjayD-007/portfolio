import * as THREE from "three";
import { CORRIDOR } from "@/config/corridor";

const { L, W } = CORRIDOR.geometry;

// World positions of the walls the border runs alongside
const SIDE = (W / 2).toFixed(3); // left wall at -SIDE, right wall at +SIDE
const CORNER_Z = (-L - (L - 4)).toFixed(3); // right wall ends here and the hall turns
const BACK_Z = (-2 * L).toFixed(3); // end wall

/**
 * Carpet border that follows the L-shaped floor plan, so it bends right into the
 * turn. Spread onto every floor material. It works from world position, so it
 * stays put and seamless while the segments loop.
 */
export const carpetBorder = {
  onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCarpetPos;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvCarpetPos = (modelMatrix * vec4(transformed, 1.0)).xyz;"
      );

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCarpetPos;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float leftWall = vCarpetPos.x + ${SIDE};
          float backWall = vCarpetPos.z - (${BACK_Z});
          // Right wall and the turn's near wall, which meet at the inner corner
          float rightCorner = max(${SIDE} - vCarpetPos.x, ${CORNER_Z} - vCarpetPos.z);
          float d = min(min(leftWall, backWall), rightCorner);

          // One screen pixel in world units, taken from whichever wall is nearest.
          // Differentiating d itself smears the corners where the walls swap.
          float px = fwidth(rightCorner);
          if (d == leftWall) px = fwidth(leftWall);
          if (d == backWall) px = fwidth(backWall);
          px = max(px, 0.0001);

          // Anti-aliased lines: true width up close, never vanishing far away
          float edge = clamp((0.08 - d) / px + 0.5, 0.0, 1.0);
          float stripe = clamp((0.012 - abs(d - 0.11)) / px + 0.5, 0.0, 1.0);
          stripe = max(stripe, clamp((0.005 - abs(d - 0.16)) / px + 0.5, 0.0, 1.0));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.3, 0.45, 0.5), edge);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.36, 0.1), stripe);
        }`
      );
  },
};
