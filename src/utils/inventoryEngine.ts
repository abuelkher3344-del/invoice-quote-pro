import { createId } from '../constants/defaults';
import type {
  InventoryLog,
  InvoiceDocument,
  Product,
} from '../types/invoice';
import { roundCurrency } from './formatters';
import { calculateInvoiceTotals, isInvoiceType } from './invoiceEngine';

function getSignedFactor(docType: InvoiceDocument['docType']): number {
  if (isInvoiceType(docType)) return -1;
  if (docType === 'return') return 1;
  return 0;
}

function collectProductEffects(
  doc: InvoiceDocument | null | undefined,
  products: Product[],
): Map<string, number> {
  const map = new Map<string, number>();
  if (!doc) return map;

  const factor = getSignedFactor(doc.docType);
  if (factor === 0) return map;

  for (const item of doc.items) {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    if (qty === 0) continue;

    const matched = products.find(
      (p) =>
        (item.productId && p.id === item.productId) ||
        (item.itemCode.trim() &&
          p.code.trim().toLowerCase() === item.itemCode.trim().toLowerCase()),
    );
    if (!matched) continue;

    map.set(matched.id, (map.get(matched.id) ?? 0) + qty * factor);
  }

  return map;
}

export function applyDocumentStockChange(
  products: Product[],
  doc: InvoiceDocument,
  previousSavedDoc: InvoiceDocument | null,
  actorName: string,
): { updatedProducts: Product[]; newLogs: InventoryLog[] } {
  const nextFactor = getSignedFactor(doc.docType);
  const oldEffects =
    previousSavedDoc && previousSavedDoc.stockApplied
      ? collectProductEffects(previousSavedDoc, products)
      : new Map<string, number>();
  const newEffects =
    nextFactor !== 0 ? collectProductEffects(doc, products) : new Map<string, number>();

  const affectedIds = new Set<string>([
    ...oldEffects.keys(),
    ...newEffects.keys(),
  ]);

  if (affectedIds.size === 0) {
    return { updatedProducts: products, newLogs: [] };
  }

  const now = new Date().toISOString();
  const newLogs: InventoryLog[] = [];

  const updatedProducts = products.map((product) => {
    if (!affectedIds.has(product.id)) return product;

    const oldDelta = oldEffects.get(product.id) ?? 0;
    const newDelta = newEffects.get(product.id) ?? 0;
    const netDelta = roundCurrency(newDelta - oldDelta, 3);
    if (netDelta === 0) return product;

    const previousQty = product.stockQuantity;
    const nextQty = Math.max(0, roundCurrency(previousQty + netDelta, 3));

    const type: InventoryLog['type'] =
      doc.docType === 'return'
        ? 'return'
        : netDelta < 0
          ? 'sale'
          : 'adjustment_in';

    newLogs.push({
      id: createId('invlog'),
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      type,
      quantityDelta: netDelta,
      previousQty,
      newQty: nextQty,
      reference: doc.docNumber || doc.id,
      note:
        doc.docType === 'return'
          ? `إرجاع أصناف من إشعار مرتجع ${doc.docNumber}`
          : `خصم تلقائي عبر ${doc.docNumber}`,
      actorName,
      createdAt: now,
    });

    return {
      ...product,
      stockQuantity: nextQty,
      updatedAt: now,
    };
  });

  return { updatedProducts, newLogs };
}

export function adjustProductStock(
  products: Product[],
  productId: string,
  delta: number,
  note: string,
  actorName: string,
): { updatedProducts: Product[]; log: InventoryLog | null } {
  if (!Number.isFinite(delta) || delta === 0) {
    return { updatedProducts: products, log: null };
  }

  let createdLog: InventoryLog | null = null;
  const now = new Date().toISOString();

  const updatedProducts = products.map((product) => {
    if (product.id !== productId) return product;
    const previousQty = product.stockQuantity;
    const newQty = Math.max(0, roundCurrency(previousQty + delta, 3));
    const actualDelta = roundCurrency(newQty - previousQty, 3);

    createdLog = {
      id: createId('invlog'),
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      type: actualDelta >= 0 ? 'adjustment_in' : 'adjustment_out',
      quantityDelta: actualDelta,
      previousQty,
      newQty,
      reference: 'تعديل يدوي',
      note: note.trim() || (actualDelta >= 0 ? 'توريد مخزون' : 'سحب مخزون'),
      actorName,
      createdAt: now,
    };

    return {
      ...product,
      stockQuantity: newQty,
      updatedAt: now,
    };
  });

  return { updatedProducts, log: createdLog };
}

export interface InventoryStats {
  totalProducts: number;
  totalUnits: number;
  totalCostValue: number;
  totalRetailValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  invoiceCount: number;
  quoteCount: number;
  returnCount: number;
  grossSalesTotal: number;
  returnsTotal: number;
  netSalesTotal: number;
}

export function getInventoryStats(
  products: Product[],
  savedDocs: InvoiceDocument[],
): InventoryStats {
  let totalUnits = 0;
  let totalCostValue = 0;
  let totalRetailValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const p of products) {
    const qty = Math.max(0, p.stockQuantity);
    totalUnits = roundCurrency(totalUnits + qty, 3);
    totalCostValue = roundCurrency(totalCostValue + qty * p.purchasePrice, 2);
    totalRetailValue = roundCurrency(totalRetailValue + qty * p.salePriceInclVat, 2);
    if (qty <= 0) {
      outOfStockCount += 1;
    } else if (qty <= p.minStockAlert) {
      lowStockCount += 1;
    }
  }

  let invoiceCount = 0;
  let quoteCount = 0;
  let returnCount = 0;
  let grossSalesTotal = 0;
  let returnsTotal = 0;

  for (const d of savedDocs) {
    const totals = calculateInvoiceTotals(d);
    if (isInvoiceType(d.docType)) {
      invoiceCount += 1;
      grossSalesTotal = roundCurrency(grossSalesTotal + totals.grandTotal, 2);
    } else if (d.docType === 'quote') {
      quoteCount += 1;
    } else if (d.docType === 'return') {
      returnCount += 1;
      returnsTotal = roundCurrency(returnsTotal + totals.grandTotal, 2);
    }
  }

  const netSalesTotal = roundCurrency(grossSalesTotal - returnsTotal, 2);

  return {
    totalProducts: products.length,
    totalUnits,
    totalCostValue,
    totalRetailValue,
    lowStockCount,
    outOfStockCount,
    invoiceCount,
    quoteCount,
    returnCount,
    grossSalesTotal,
    returnsTotal,
    netSalesTotal,
  };
}
