import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Mannequin } from "./figure/Mannequin";
import { MOVEMENTS, type Camera, type MovementId } from "./figure/poses";
import { DEG, mul, type V3 } from "./figure/vec";

export type MovementClipProps = {
  readonly movement: MovementId;
};

/** One rep takes this long. The clip length should be a whole number of reps so it loops cleanly. */
export const REP_SECONDS = 2.8;

const BACKDROP = "#131319";
const SMOOTH = Easing.bezier(0.45, 0, 0.55, 1);

const cameraPosition = ({ azimuth, elevation, distance }: Camera): [number, number, number] => {
  const a = azimuth * DEG;
  const e = elevation * DEG;
  return [
    distance * Math.sin(a) * Math.cos(e),
    distance * Math.sin(e),
    distance * Math.cos(a) * Math.cos(e),
  ];
};

/** Lights are placed relative to the point the camera looks at, which is the origin. */
const Lights: React.FC = () => (
  <>
    <hemisphereLight args={["#e4e6ff", "#2b2b36", 0.95]} />
    {/* Key light from the front right. It also casts the floor shadow and the pool of light. */}
    <spotLight
      position={[110, 380, 300]}
      angle={0.42}
      penumbra={1}
      decay={0}
      intensity={2.6}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-radius={5}
      shadow-camera-near={100}
      shadow-camera-far={1200}
    />
    <directionalLight position={[-260, 120, 240]} intensity={0.5} color="#cfd6ff" />
    {/* Purple rim from behind, to separate the figure from the dark background. */}
    <directionalLight position={[-200, 160, -260]} intensity={2.6} color="#b98ae6" />
  </>
);

/** A soft pool of light on the floor that fades into the backdrop, with the figure's shadow on top. */
const Floor: React.FC = () => {
  const pool = useMemo(() => {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(132, 128, 168, 0.44)");
    gradient.addColorStop(0.3, "rgba(126, 122, 162, 0.27)");
    gradient.addColorStop(0.65, "rgba(120, 116, 156, 0.08)");
    gradient.addColorStop(1, "rgba(120, 116, 156, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[420, 72]} />
        <meshBasicMaterial map={pool} transparent depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <shadowMaterial transparent opacity={0.55} />
      </mesh>
    </>
  );
};

/** The only part that changes from frame to frame. */
const Performer: React.FC<MovementClipProps> = ({ movement }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { pose, startsAtTop } = MOVEMENTS[movement];
  const rep = REP_SECONDS * fps;

  // Work, hold, return slower, short pause. Push ups run the other way round: lower first, then push.
  const effort = startsAtTop
    ? interpolate(frame % rep, [0, 0.44 * rep, 0.52 * rep, 0.86 * rep, rep], [1, 0, 0, 1, 1], {
        easing: [SMOOTH, Easing.linear, SMOOTH, Easing.linear],
      })
    : interpolate(frame % rep, [0, 0.34 * rep, 0.46 * rep, 0.9 * rep, rep], [0, 1, 1, 0, 0], {
        easing: [SMOOTH, Easing.linear, SMOOTH, Easing.linear],
      });

  return <Mannequin pose={pose(effort)} effort={effort} />;
};

export const MovementClip: React.FC<MovementClipProps> = ({ movement }) => {
  const { width, height } = useVideoConfig();
  const { camera } = MOVEMENTS[movement];
  // The scene is shifted so the camera target sits at the origin, which is where the camera looks.
  const offset = mul(camera.target, -1) as V3;

  return (
    <AbsoluteFill style={{ backgroundColor: BACKDROP }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFShadowMap }}
        flat
        camera={{ fov: 24, near: 20, far: 4000, position: cameraPosition(camera) }}
      >
        <Lights />
        <group position={[...offset]}>
          <Floor />
          <Performer movement={movement} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
