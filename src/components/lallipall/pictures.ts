/** Lallipall as `art/him.py` draws him, a strip of faces for each hat; a unit is the oak's. */
import type { Hat } from '../../engine/lallipall';
import { byName } from '../world/pictureSet';
import type { PieceBox } from '../world/FlatPiece';
import places from './art/places.json';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const himUrl = (hat: Hat): string => URLS[hat] ?? '';
export const himBox = (hat: Hat): PieceBox => places[hat];
