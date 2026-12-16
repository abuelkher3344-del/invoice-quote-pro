import { describe, expect, it } from 'vitest';
import {
  PRO_DEFAULT_STORE_IDENTITY,
  createEmptyDocument,
  createSampleProducts,
} from '../constants/defaults';
import {
  adjustProductStock,
  applyDocumentStockChange,
  getInventoryStats,
} from './inventoryEngine';

describe('inventoryEngine stock movements and stats', () => {
  it('deducts stock on invoice save, adjusts delta on edit, and restores on return', () => {
    const products = createSampleProducts(); // PRD-101 has stock 24
    const inv = createEmptyDocument(
      'tax_invoice',
      'INV-2026-0001',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-17',
      '10:30',
    );
    inv.items = [
      {
        id: 'i1',
        productId: 'prd_sample_1',
        itemCode: 'PRD-101',
        name: 'قارئ باركود',
        quantity: 4,
        unitPrice: 280,
      },
    ];

    // 1. First invoice save deducts 4 => 20
    const res1 = applyDocumentStockChange(products, inv, null, 'أحمد');
    const p1 = res1.updatedProducts.find((p) => p.id === 'prd_sample_1')!;
    expect(p1.stockQuantity).toBe(20);
    expect(res1.newLogs).toHaveLength(1);
    expect(res1.newLogs[0].quantityDelta).toBe(-4);

    // 2. Edit saved invoice from qty 4 to qty 6 => delta -2 => 18 (no double deduction)
    const savedInv = { ...inv, stockApplied: true };
    const editedInv = {
      ...savedInv,
      items: [{ ...inv.items[0], quantity: 6 }],
    };
    const res2 = applyDocumentStockChange(
      res1.updatedProducts,
      editedInv,
      savedInv,
      'أحمد',
    );
    const p2 = res2.updatedProducts.find((p) => p.id === 'prd_sample_1')!;
    expect(p2.stockQuantity).toBe(18);
    expect(res2.newLogs[0].quantityDelta).toBe(-2);

    // 3. Return 2 units => restores +2 => 20
    const ret = createEmptyDocument(
      'return',
      'RET-2026-0001',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-17',
      '11:00',
    );
    ret.items = [{ ...inv.items[0], quantity: 2 }];
    const res3 = applyDocumentStockChange(
      res2.updatedProducts,
      ret,
      null,
      'أحمد',
    );
    const p3 = res3.updatedProducts.find((p) => p.id === 'prd_sample_1')!;
    expect(p3.stockQuantity).toBe(20);
    expect(res3.newLogs[0].type).toBe('return');
  });

  it('supports manual stock adjustment and calculates net sales stats', () => {
    const products = createSampleProducts();
    const adj = adjustProductStock(products, 'prd_sample_3', 10, 'توريد جديد', 'المالك');
    expect(
      adj.updatedProducts.find((p) => p.id === 'prd_sample_3')!.stockQuantity,
    ).toBe(13);
    expect(adj.log?.quantityDelta).toBe(10);

    const inv = createEmptyDocument(
      'tax_invoice',
      'INV-2026-0010',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-17',
    );
    inv.vatEnabled = false;
    inv.items = [{ id: '1', itemCode: 'A1', name: 'صنف', quantity: 1, unitPrice: 1000 }];

    const ret = createEmptyDocument(
      'return',
      'RET-2026-0001',
      PRO_DEFAULT_STORE_IDENTITY,
      '2026-12-17',
    );
    ret.vatEnabled = false;
    ret.items = [{ id: '2', itemCode: 'A1', name: 'صنف', quantity: 1, unitPrice: 250 }];

    const stats = getInventoryStats(adj.updatedProducts, [inv, ret]);
    expect(stats.grossSalesTotal).toBe(1000);
    expect(stats.returnsTotal).toBe(250);
    expect(stats.netSalesTotal).toBe(750);
  });
});
