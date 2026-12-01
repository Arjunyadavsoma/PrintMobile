/**
 * Pure-JS minimal valid PDF builder for live upload tests.
 *
 * pdf-lib (the SaaS parser) accepts these: a real xref table with exact byte
 * offsets, N page objects, Helvetica text content streams, and a filler text
 * string large enough to push the file past the 2 MiB chunk boundary.
 * No binary fixtures are committed to the repository.
 */

export function buildPdf(pages: number, page1FillerChars = 0): Buffer {
  const pageObjects: string[] = [];
  const contentStreams: string[] = [];
  for (let i = 0; i < pages; i++) {
    const contentRef = 3 + pages + i;
    pageObjects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
        `/Resources << /Font << /F1 ${3 + 2 * pages} 0 R >> >> /Contents ${contentRef} 0 R >>`,
    );
  }
  for (let i = 0; i < pages; i++) {
    const text =
      i === 0 && page1FillerChars > 0
        ? `Printelyx live E2E filler ${'A'.repeat(page1FillerChars)}`
        : `Printelyx live E2E test page ${i + 1} of ${pages}`;
    const stream = `BT /F1 12 Tf 40 780 Td (${text}) Tj ET`;
    contentStreams.push(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
  }
  const objects: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageObjects.map((_, i) => `${3 + i} 0 R`).join(' ')}] /Count ${pages} >>`,
    ...pageObjects,
    ...contentStreams,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(out, 'latin1');
  const size = objects.length + 1;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  out += `${xref}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
