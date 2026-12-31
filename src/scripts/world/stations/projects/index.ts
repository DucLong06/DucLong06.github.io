/** stations/projects — stand-in until the real station is built. */
import { placeholder } from '../../registry';
import type { CreateStation } from '../../types';

export const create: CreateStation = (kit) => placeholder(kit, 'projects', 'cone', 20, 0.12);
