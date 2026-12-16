import type {
  AppEdition,
  InvoiceDocument,
  InvoiceTotals,
  StoreIdentity,
} from '../types/invoice';
import { DocumentSheet } from './DocumentSheet';

interface PrintDocumentProps {
  edition: AppEdition;
  identity: StoreIdentity;
  doc: InvoiceDocument;
  totals: InvoiceTotals;
}

export function PrintDocument({
  edition,
  identity,
  doc,
  totals,
}: PrintDocumentProps) {
  return (
    <section className="print-only-document" aria-hidden="true">
      <DocumentSheet
        edition={edition}
        identity={identity}
        doc={doc}
        totals={totals}
      />
    </section>
  );
}
