/** stations/about — stand-in until the real station is built. */
import { placeholder } from '../../registry';
import type { CreateStation } from '../../types';

export const create: CreateStation = (kit) => placeholder(kit, 'about', 'box', 7, 0.72);
