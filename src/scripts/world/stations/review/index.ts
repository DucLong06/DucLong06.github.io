/** stations/review — stand-in until the real station is built. */
import { placeholder } from '../../registry';
import type { CreateStation } from '../../types';

export const create: CreateStation = (kit) => placeholder(kit, 'review', 'ring', 16, 0.5);
