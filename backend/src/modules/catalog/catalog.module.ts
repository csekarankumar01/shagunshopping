import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/inventory.module.js';
import { CatalogController, OwnerCatalogController, UploadsController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [InventoryModule],
  controllers: [CatalogController, OwnerCatalogController, UploadsController],
  providers: [CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
