/** capability.ts — who gets 3D. WebGL itself is only known once a renderer is made. */
export const prefersReducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** False when the visitor saves data or the device is short of memory. */
export function canRender3d(): boolean {
  const { connection, deviceMemory } = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return !connection?.saveData && (deviceMemory ?? 8) >= 3;
}
