import React from "react";
import * as THREE from "three";
import type { Ellipsoid, Pose } from "./poses";
import { across, add, cross, len, mix, mul, norm, sub, type V3 } from "./vec";

/**
 * Draws a pose as a jointed mannequin: tapered tubes for the limbs, balls at
 * the joints, ellipsoids for trunk and head, plus the kettlebell and the
 * highlighted muscles. Nothing here knows about time; it only draws joints.
 */

const BODY = new THREE.MeshStandardMaterial({ color: "#dadae4", roughness: 0.62 });
const FACE = new THREE.MeshStandardMaterial({ color: "#a4a4b4", roughness: 0.7 });
const IRON = new THREE.MeshStandardMaterial({
  color: "#9b59b6",
  roughness: 0.38,
  metalness: 0.2,
});
const IRON_HANDLE = new THREE.MeshStandardMaterial({
  color: "#c39be0",
  roughness: 0.38,
  metalness: 0.2,
});

const SPHERE = new THREE.SphereGeometry(1, 48, 32);
/** A unit-length tube, `at` cm thick where it starts and `to` cm thick where it ends. */
const tube = (at: number, to: number) =>
  new THREE.CylinderGeometry(to, at, 1, 36, 1, true);

const UPPER_ARM = tube(5.6, 4.5);
const FOREARM = tube(4.4, 3.3);
const THIGH = tube(8.2, 5.9);
const SHIN = tube(5.8, 3.9);
const FOOT = tube(4.4, 3.3);
const NECK = tube(4.9, 4.4);
const YOKE = tube(6, 6);
const HANDLE = new THREE.TorusGeometry(6, 1.7, 20, 56);

const UP = new THREE.Vector3(0, 1, 0);
const vec = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) =>
  new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

const Ball: React.FC<{ at: V3; r: number }> = ({ at, r }) => (
  <mesh geometry={SPHERE} material={BODY} position={[...at]} scale={r} castShadow />
);

const Tube: React.FC<{ from: V3; to: V3; geometry: THREE.BufferGeometry }> = ({
  from,
  to,
  geometry,
}) => {
  const span = sub(to, from);
  return (
    <mesh
      geometry={geometry}
      material={BODY}
      position={[...mix(from, to, 0.5)]}
      quaternion={new THREE.Quaternion().setFromUnitVectors(UP, vec(norm(span)))}
      scale={[1, len(span), 1]}
      castShadow
    />
  );
};

const Blob: React.FC<{ shape: Ellipsoid; children?: React.ReactNode; material?: THREE.Material }> = ({
  shape,
  children,
  material,
}) => {
  const x = vec(norm(shape.x));
  const z = new THREE.Vector3().crossVectors(x, vec(shape.y)).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  return (
    <mesh
      geometry={SPHERE}
      material={material}
      position={[...shape.c]}
      quaternion={basis(x, y, z)}
      scale={[...shape.r]}
      castShadow
    >
      {children}
    </mesh>
  );
};

const Trunk: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { pelvis, waist, neck, head, side, sh } = pose;
  const chest = mix(waist, neck, 0.56);
  const headUp = norm(sub(head, neck));
  const face = norm(cross(side, headUp));
  return (
    <>
      <Blob
        shape={{ c: pelvis, x: side, y: sub(waist, pelvis), r: [15.2, 11.5, 9.6] }}
        material={BODY}
      />
      <Blob
        shape={{
          c: mix(pelvis, chest, 0.5),
          x: side,
          y: sub(chest, pelvis),
          r: [13.4, len(sub(chest, pelvis)) / 2 + 7, 8.8],
        }}
        material={BODY}
      />
      <Blob
        shape={{ c: chest, x: side, y: sub(neck, waist), r: [18.2, 16.5, 11] }}
        material={BODY}
      />
      <Tube from={sh[1]} to={sh[0]} geometry={YOKE} />
      <Tube from={mix(waist, neck, 0.9)} to={head} geometry={NECK} />
      <Blob shape={{ c: head, x: side, y: headUp, r: [9.2, 11.2, 10.2] }} material={BODY} />
      <Blob
        shape={{
          c: add(add(head, mul(face, 7.4)), mul(headUp, -0.6)),
          x: side,
          y: headUp,
          r: [6.4, 8, 3.4],
        }}
        material={FACE}
      />
    </>
  );
};

const Arm: React.FC<{ sh: V3; el: V3; ha: V3 }> = ({ sh, el, ha }) => (
  <>
    <Ball at={sh} r={6.4} />
    <Tube from={sh} to={el} geometry={UPPER_ARM} />
    <Ball at={el} r={4.6} />
    <Tube from={el} to={mix(el, ha, 0.9)} geometry={FOREARM} />
    <Ball at={ha} r={4.3} />
  </>
);

const Leg: React.FC<{ hip: V3; kn: V3; an: V3; toe: V3 }> = ({ hip, kn, an, toe }) => (
  <>
    <Ball at={hip} r={8.3} />
    <Tube from={hip} to={kn} geometry={THIGH} />
    <Ball at={kn} r={6} />
    <Tube from={kn} to={an} geometry={SHIN} />
    <Ball at={an} r={4.5} />
    <Tube from={an} to={toe} geometry={FOOT} />
    <Ball at={toe} r={3.4} />
  </>
);

const Kettlebell: React.FC<{ bell: NonNullable<Pose["bell"]> }> = ({ bell }) => {
  // Local frame: the grip is the origin, the ball hangs along -Y, the handle bar runs along X.
  const y = vec(norm(bell.hang)).negate();
  const x = vec(across(bell.bar, bell.hang));
  const z = new THREE.Vector3().crossVectors(x, y);
  return (
    <group position={[...bell.grip]} quaternion={basis(x, y, z)}>
      <mesh geometry={SPHERE} material={IRON} position={[0, -15.5, 0]} scale={9} castShadow />
      <mesh geometry={HANDLE} material={IRON_HANDLE} position={[0, -6.2, 0]} castShadow />
    </group>
  );
};

export const Mannequin: React.FC<{ pose: Pose; effort: number }> = ({ pose, effort }) => (
  <>
    <Trunk pose={pose} />
    {[0, 1].map((i) => (
      <React.Fragment key={i}>
        <Arm sh={pose.sh[i]} el={pose.el[i]} ha={pose.ha[i]} />
        <Leg hip={pose.hip[i]} kn={pose.kn[i]} an={pose.an[i]} toe={pose.toe[i]} />
      </React.Fragment>
    ))}
    {pose.muscles.map((muscle, i) => (
      <Blob key={i} shape={muscle}>
        {/* Glows brighter as the muscle contracts. */}
        <meshStandardMaterial
          color="#ff6b4a"
          emissive="#ff3a1c"
          emissiveIntensity={0.25 + 0.45 * effort}
          roughness={0.5}
        />
      </Blob>
    ))}
    {pose.bell ? <Kettlebell bell={pose.bell} /> : null}
  </>
);
