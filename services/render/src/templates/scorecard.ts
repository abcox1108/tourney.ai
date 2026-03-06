import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export async function renderClubClassicScorecard(
  eventName: string,
  groupNumber: number,
  players: string[],
  qrUrl: string,
): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'LETTER', margin: 48 });
  const chunks: Buffer[] = [];

  doc.on('data', (chunk) => chunks.push(chunk as Buffer));

  doc.fontSize(24).text('Club Classic Scorecard', { align: 'center' });
  doc.moveDown();
  doc.fontSize(14).text(`Event: ${eventName}`);
  doc.text(`Group: ${groupNumber}`);
  doc.moveDown();
  doc.fontSize(12).text('Players:');

  players.forEach((player) => doc.text(`- ${player}`));

  doc.moveDown();
  doc.text('Holes 1-18');
  for (let i = 1; i <= 18; i += 1) {
    doc.text(`Hole ${i}: ____`);
  }

  const dataUrl = await QRCode.toDataURL(qrUrl);
  const imageBuffer = Buffer.from(dataUrl.split(',')[1], 'base64');
  doc.image(imageBuffer, 420, 80, { width: 130 });
  doc.fontSize(9).text('Scan for mobile scoring', 420, 220, { width: 130, align: 'center' });

  doc.end();

  return await new Promise((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
}
