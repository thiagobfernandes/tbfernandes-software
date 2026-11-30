import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

import type { Upload } from '../domain/study-material';

const execute = promisify(execFile);
function imageMime(data: Buffer) {
  if (data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')))
    return 'image/png';
  if (data[0] === 255 && data[1] === 216) return 'image/jpeg';
  if (
    data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'image/webp';
  throw new BadRequestException('Envie uma imagem PNG, JPEG ou WebP.');
}
async function renderPdf(
  dir: string,
  options: { cwd: string; timeout: number; env: NodeJS.ProcessEnv },
) {
  const { stdout } = await execute('pdfinfo', ['material.pdf'], options);
  const count = Number(/^Pages:\s+(\d+)/m.exec(stdout)?.[1]);
  if (!count || count > 200)
    throw new BadRequestException('O material deve ter entre 1 e 200 páginas.');
  await execute(
    'pdftoppm',
    ['-jpeg', '-scale-to', '1600', 'material.pdf', 'page'],
    options,
  );
  await execute(
    'pdftoppm',
    ['-jpeg', '-scale-to', '224', 'material.pdf', 'thumb'],
    options,
  );
  const files = (await readdir(dir))
    .filter((name) => /^page-\d+\.jpg$/.test(name))
    .sort((left, right) => left.localeCompare(right, 'en', { numeric: true }));
  if (files.length !== count) throw new Error('Incomplete rendering');
  return Promise.all(
    files.map(async (name) => ({
      mime: 'image/jpeg',
      data: await readFile(join(dir, name)),
      thumbnail: await readFile(join(dir, name.replace('page-', 'thumb-'))),
    })),
  );
}
function conversionOptions(dir: string) {
  return {
    cwd: dir,
    timeout: 90000,
    env: {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      HOME: dir,
      TMPDIR: dir,
      TEMP: dir,
      TMP: dir,
      LC_ALL: 'C',
    },
  };
}
export async function previews(kind: string, file: Upload) {
  if (kind === 'image')
    return [{ mime: imageMime(file.buffer), data: file.buffer }];
  const dir = await mkdtemp(join(tmpdir(), 'study-'));
  const options = conversionOptions(dir);
  try {
    const ppt = kind === 'pptx';
    if (
      ppt
        ? file.buffer.readUInt16BE(0) !== 0x504b
        : !file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-'))
    )
      throw new BadRequestException('Formato de arquivo inválido.');
    await writeFile(
      join(dir, ppt ? 'material.pptx' : 'material.pdf'),
      file.buffer,
    );
    if (ppt)
      await execute(
        'soffice',
        [
          '-env:UserInstallation=' + pathToFileURL(join(dir, 'profile')).href,
          '--headless',
          '--convert-to',
          'pdf:impress_pdf_Export',
          '--outdir',
          dir,
          'material.pptx',
        ],
        options,
      );
    return await renderPdf(dir, options);
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      throw new ServiceUnavailableException(
        'Conversor de documentos indisponível.',
      );
    throw new BadRequestException('Não foi possível ler este documento.');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
