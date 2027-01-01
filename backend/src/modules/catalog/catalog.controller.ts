import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BadRequestException, Controller, Get, Inject, NotFoundException, Param, ParseUUIDPipe, Post, Put, Res,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { productInputSchema, stockAdjustSchema, type ProductInput } from '@shagun/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { OwnerOnly, Public } from '../../common/access.js';
import { ValidBody, ValidQuery } from '../../common/zod.pipe.js';
import { APP_CONFIG } from '../../config/config.module.js';
import type { AppConfig } from '../../config/load-config.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { CatalogService, type ProductQuery } from './catalog.service.js';

const text = z.string().trim().max(80).optional();
const querySchema = z.object({
  q: text, category: text, brand: text, skin: text,
  sort: z.enum(['new', 'price_asc', 'price_desc']).optional(),
  featured: z.literal('true').optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public() @Get()
  list(@ValidQuery(querySchema) query: ProductQuery) {
    return this.catalog.list(query);
  }

  @Public() @Get('facets')
  facets() {
    return this.catalog.facets();
  }

  @Public() @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.catalog.bySlug(slug);
  }
}

@OwnerOnly()
@Controller('owner')
export class OwnerCatalogController {
  constructor(
    private readonly catalog: CatalogService,
    private readonly inventory: InventoryService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('products')
  list() {
    return this.catalog.ownerList();
  }

  @Get('products/:id')
  one(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalog.ownerGet(id);
  }

  @Post('products')
  create(@ValidBody(productInputSchema) body: ProductInput) {
    return this.catalog.create(body);
  }

  @Put('products/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @ValidBody(productInputSchema) body: ProductInput) {
    return this.catalog.update(id, body);
  }

  @Get('stock')
  stock(@ValidQuery(z.object({ q: text })) query: { q?: string }) {
    return this.catalog.stockList(query.q);
  }

  @Post('stock/adjust')
  async adjust(@ValidBody(stockAdjustSchema) body: { variantId: string; delta: number; note: string }) {
    await this.inventory.adjust(body.variantId, body.delta, body.note);
    return {};
  }

  @Post('uploads')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 3 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file?: { buffer: Buffer }) {
    const extension = file && imageType(file.buffer);
    if (!file || !extension) throw new BadRequestException('Choose a JPG, PNG or WebP image under 3 MB');
    const name = `${randomUUID()}.${extension}`;
    await mkdir(this.config.uploadDir, { recursive: true });
    await writeFile(join(this.config.uploadDir, name), file.buffer);
    return { url: `/api/v1/uploads/${name}` };
  }
}

/** Judged by the file's own bytes, never by its name. */
function imageType(data: Buffer) {
  if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (data.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

@Controller('uploads')
export class UploadsController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Public() @Get(':name')
  file(@Param('name') name: string, @Res() response: Response) {
    if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(name)) throw new NotFoundException();
    response.sendFile(name, { root: this.config.uploadDir, maxAge: '7d' });
  }
}
