/**
 * limb.ts — a two-bone limb that reaches for a point. Arms and legs both use it,
 * so hands stay on the gate and feet stay on the floor while the body moves.
 */
import { Group, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

export interface Limb {
  root: Group;
  lower: Group;
  end: Group;
  /** Bends the limb so its end meets `target` (parent space, from the joint). Returns the lower bone's rotation in parent space. */
  reach(target: Vector3, pole: Vector3): Quaternion;
}

const basis = new Matrix4();
const along = new Vector3();
const side = new Vector3();
const elbow = new Vector3();
const hinge = new Vector3();
const up = new Vector3();
const front = new Vector3();

/** Rotation that points -Y along `direction` and turns around `hinge`. */
function pointBone(out: Quaternion, direction: Vector3): Quaternion {
  up.copy(direction).normalize().negate();
  front.crossVectors(hinge, up);
  return out.setFromRotationMatrix(basis.makeBasis(hinge, up, front));
}

export function createLimb(upperLength: number, lowerLength: number): Limb {
  const root = new Group();
  const lower = new Group();
  const end = new Group();
  lower.position.y = -upperLength;
  end.position.y = -lowerLength;
  root.add(lower);
  lower.add(end);
  const lowerRotation = new Quaternion();

  return {
    root, lower, end,
    reach(target, pole) {
      const distance = MathUtils.clamp(target.length(), 0.08, upperLength + lowerLength - 0.002);
      along.copy(target).normalize();
      side.copy(pole).addScaledVector(along, -pole.dot(along)).normalize();
      hinge.crossVectors(along, side);
      const cos = (upperLength ** 2 + distance ** 2 - lowerLength ** 2) / (2 * upperLength * distance);
      const bend = Math.acos(MathUtils.clamp(cos, -1, 1));
      elbow.set(0, 0, 0)
        .addScaledVector(along, Math.cos(bend) * upperLength)
        .addScaledVector(side, Math.sin(bend) * upperLength);
      pointBone(root.quaternion, elbow);
      pointBone(lowerRotation, along.multiplyScalar(distance).sub(elbow));
      lower.quaternion.copy(root.quaternion).invert().multiply(lowerRotation);
      return lowerRotation;
    },
  };
}
