/**
 * hand.ts — one of Long's hands, aimed by where the palm must be. `k` brings it
 * from hanging (0) onto the thing (1), so a scrubbed story hits every contact.
 */
import { Quaternion, Vector3 } from 'three';
import type { HandGoal } from '../../../stage/actor';
import { handRotation } from '../../../stage/poses';

const UP = new Vector3(0, 1, 0);

/** Palm and finger directions in station space. `side` 0 right, 1 left. */
export const palmTo = (side: 0 | 1, palm: [number, number, number], fingers: [number, number, number]): Quaternion =>
  handRotation(side ? 1 : -1, new Vector3(...palm), new Vector3(...fingers));

export function createHand(side: 0 | 1) {
  const s = side ? 1 : -1;
  const goal: HandGoal = { at: new Vector3(), turn: new Quaternion(), speed: Infinity, grip: 0 };
  const hanging = palmTo(side, [-s, 0, 0], [0, -1, 0]);
  const hang = new Vector3();
  const offset = new Vector3();
  const rest = new Quaternion();
  return (feet: Vector3, heading: number, palm: Vector3, turn: Quaternion, k: number, grip = 0): HandGoal | null => {
    if (k <= 0.001) return null;
    hang.set(s * 0.24, 0.88, 0.04).applyAxisAngle(UP, heading);
    hang.x += feet.x;
    hang.z += feet.z;
    rest.setFromAxisAngle(UP, heading).multiply(hanging);
    goal.turn!.slerpQuaternions(rest, turn, k);
    goal.at.lerpVectors(hang, palm, k).sub(offset.set(-s * 0.018, -0.075, 0).applyQuaternion(goal.turn!));
    goal.grip = grip;
    return goal;
  };
}
