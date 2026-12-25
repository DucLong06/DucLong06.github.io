import { Matrix4, Quaternion, Vector3 } from 'three';

/** Hand rotation from where the palm faces and where the fingers point. `side`: -1 right hand, 1 left. */
export function handRotation(side: number, palm: Vector3, fingers: Vector3): Quaternion {
  const x = palm.clone().normalize().multiplyScalar(-side);
  const y = fingers.clone().normalize().negate();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
}
