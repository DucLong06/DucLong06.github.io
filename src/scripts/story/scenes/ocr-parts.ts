/**
 * ocr-parts.ts — the sheet with its nine characters, and the tiles they turn
 * into: handwriting on one face, clean type on the other.
 */
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type CanvasTexture, type Ray } from 'three';
import { drawn, glow, outline, plate } from '../kit';
import type { Colors } from '../types';
import { BOTTOM, LETTERS, SPACE, TOP, YEARS, handwritten } from './ocr-glyphs';

const SHEET = { width: 0.95, height: 0.66 };
const CAP = 0.2;                        // metres on the sheet
const LEFT = -0.34;
const BASELINE = [0.07, -0.24];         // letters, digits
export const BOX_HEIGHT = (TOP - BOTTOM) * CAP;
export const ROW_Y = BASELINE.map((y) => y + ((TOP + BOTTOM) / 2) * CAP);
export const SPAN = { from: -0.38, to: 0.4 };
const PAPER = '#F3F3F0';

export interface Layout {
  tile: { width: number; height: number; pitch: number };
  first: [Vector3, Vector3];            // first tile of the letters and of the digits
}

export interface Character {
  row: 0 | 1;
  /** centre and width of its box on the sheet */
  at: Vector3;
  width: number;
  /** where its tile lands */
  slot: Vector3;
  ink: MeshBasicMaterial;
  box: Mesh<Mesh['geometry'], MeshBasicMaterial>;
  tile: Group;
  faces: MeshBasicMaterial[];
  /** per sheet variant: handwriting and clean type */
  maps: [CanvasTexture, CanvasTexture][];
}

const typed = (char: string, color: string) => drawn(170, 230, (c) => {
  c.fillStyle = color;
  c.font = '650 160px "Mona Sans Variable", sans-serif';
  c.textAlign = 'center';
  c.fillText(char, 85, 180);
});

export function createSheet(colors: Colors, { tile, first }: Layout, random: () => number) {
  const sheet = new Group();
  const paper = glow(PAPER);
  paper.transparent = true;
  const page = plate(SHEET.width, SHEET.height, paper, 0.02);
  page.renderOrder = -1;                // it fades, and would otherwise sort over the lower row of ink
  sheet.add(page);
  const tiles = new Group();
  const size = new PlaneGeometry(tile.width, tile.height);

  // Each year differs in its last digit, and each sheet in how the hand shook.
  const variants = YEARS.map((year) => [LETTERS, year].map((row) => row.map((glyph) => [handwritten(glyph, random), typed(glyph.char, colors.text)] as [CanvasTexture, CanvasTexture])));

  const characters = [LETTERS, YEARS[0]].flatMap((glyphs, row) => {
    let x = LEFT;
    let slot = 0;
    return glyphs.map((glyph, i): Character => {
      if (row === 0 && i === 2) { x += SPACE * CAP; slot += 0.5; }
      const width = glyph.advance * CAP;
      const at = new Vector3(x + width / 2, ROW_Y[row], 0.006);
      x += width;

      const ink = new MeshBasicMaterial({ transparent: true, depthWrite: false });
      const mark = new Mesh(new PlaneGeometry(width, BOX_HEIGHT), ink);
      mark.position.copy(at);
      const box = outline(width, BOX_HEIGHT * 0.94, glow(colors.cobalt, 0.99), 0.012, 0.015) as Character['box'];
      box.position.copy(at).setZ(0.008);
      sheet.add(mark, box);

      const front = new MeshBasicMaterial({ transparent: true, depthWrite: false });
      const back = front.clone();
      const faces = [glow(PAPER), front, glow(colors.cobalt), back];
      const card = new Group();
      faces.forEach((material, n) => {
        material.transparent = true;
        const face = n % 2 ? new Mesh(size, material) : plate(tile.width, tile.height, material, 0.025);
        face.position.z = (n < 2 ? 1 : -1) * (n % 2 ? 0.006 : 0.003);
        if (n >= 2) face.rotation.y = Math.PI;
        card.add(face);
      });
      tiles.add(card);
      const land = new Vector3(first[row].x + slot++ * tile.pitch, first[row].y, first[row].z);
      return { row: row as 0 | 1, at, width, slot: land, ink, box, tile: card, faces, maps: variants.map((v) => v[row][i]) };
    });
  });

  const scan = plate(0.022, 0.34, glow(colors.accent), 0.01);
  scan.position.z = 0.02;
  sheet.add(scan);

  return {
    sheet, tiles, characters, scan, paper,
    write(variant: number) {
      for (const { ink, faces, maps } of characters) {
        [ink.map, faces[3].map] = maps[variant];
        faces[1].map = ink.map;
      }
    },
  };
}

/** Is the ray over a width x height rectangle that faces +z? */
export function over(ray: Ray, x: number, y: number, z: number, width: number, height: number): boolean {
  const k = (z - ray.origin.z) / ray.direction.z;
  return Math.abs(ray.origin.x + ray.direction.x * k - x) < width / 2 && Math.abs(ray.origin.y + ray.direction.y * k - y) < height / 2;
}
