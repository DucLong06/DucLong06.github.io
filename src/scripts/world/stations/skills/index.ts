/** stations/skills — stand-in until the real station is built. */
import { placeholder } from '../../registry';
import type { CreateStation } from '../../types';

export const create: CreateStation = (kit) => placeholder(kit, 'skills', 'ring', 14, 0.85);
