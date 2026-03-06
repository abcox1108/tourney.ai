import PDFDocument from 'pdfkit';

export async function renderCartSign(eventName: string, groupNumber: number, players: string[]): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'LETTER', layout: 'landscape', margin: 36 });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => chunks.push(chunk as Buffer));

  doc.rect(20, 20, 752, 572).stroke('#111');
  doc.fontSize(40).text('Cart Sign', { align: 'center' });
  doc.moveDown(0.5);
  doc.fontSize(24).text(eventName, { align: 'center' });
  doc.fontSize(52).text(`Group ${groupNumber}`, { align: 'center' });
  doc.moveDown(0.5);
  players.forEach((player) => doc.fontSize(28).text(player, { align: 'center' }));

  doc.end();
  return await new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
}
