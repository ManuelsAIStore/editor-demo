import made from '../generated/photos.json';
import { link } from './site';

interface Made { src: string; widths: [name: string, width: number][]; width: number; height: number }
/** The sizes of a picture that scripts/prepare.ts made, by its place in the photos folder */
export function picture(file: string) {
  const { src, widths, width, height } = (made as unknown as Record<string, Made>)[file]!;
  return { src: link(src), srcset: widths.map(([name, w]) => `${link(name)} ${w}w`).join(', '), width, height };
}
