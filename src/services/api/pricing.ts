/**
 * Pricing API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * The quote is server-authoritative: the client displays it and never
 * computes or mutates money.
 */

import {ApiClient} from './client';
import {PageRange} from '../../core/printConfig';
import {PaperSize, PrintColorMode, PrintSides} from '../../core/types';

export interface QuoteItemInput {
  documentId: string;
  colorMode: PrintColorMode;
  colorRanges: PageRange[];
  bwRanges: PageRange[];
  paperSize: PaperSize;
  sides: PrintSides;
  copies: number;
  orientation: 'portrait' | 'landscape';
  pageRange: PageRange | null;
  instructions?: string;
}

export interface QuoteRequest {
  shopId: string;
  items: QuoteItemInput[];
}

export interface QuoteLine {
  label: string;
  detail?: string | null;
  amount: string;
}

export interface Quote {
  /** Quote identifier when the backend provides one (needed at checkout). */
  id: string | null;
  currency: string;
  lines: QuoteLine[];
  subtotal: string | null;
  taxes: QuoteLine[];
  total: string;
}

function requireQuote(value: unknown): Quote {
  const quote = value as Partial<Quote> | null | undefined;
  if (!quote || !Array.isArray(quote.lines) || typeof quote.total !== 'string') {
    throw new TypeError('Pricing endpoint returned an invalid quote payload');
  }
  return {
    id: typeof quote.id === 'string' ? quote.id : null,
    currency: typeof quote.currency === 'string' ? quote.currency : '',
    lines: quote.lines,
    subtotal: typeof quote.subtotal === 'string' ? quote.subtotal : null,
    taxes: Array.isArray(quote.taxes) ? quote.taxes : [],
    total: quote.total,
  };
}

export const pricingApi = {
  async requestQuote(client: ApiClient, request: QuoteRequest): Promise<Quote> {
    const data = await client.post<unknown>('/pricing/quote', request);
    return requireQuote(data);
  },
};
