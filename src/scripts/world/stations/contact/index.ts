/** stations/contact — stand-in until the real station is built. */
import { placeholder } from '../../registry';
import type { CreateStation } from '../../types';

export const create: CreateStation = (kit) => placeholder(kit, 'contact', 'box', 12, 0.62);
