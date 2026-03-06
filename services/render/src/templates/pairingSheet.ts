import PDFDocument from 'pdfkit';

type PairingGroup = {
  groupNumber: number;
  teeTime: string;
  players: string[];
};

export async function renderPairingSheet(eventName: string, groups: PairingGroup[]): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'LETTER', margin: 36 });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => chunks.push(chunk as Buffer));

  doc.fontSize(22).text('Starter Pairing Sheet', { align: 'center' });
  doc.fontSize(14).text(eventName, { align: 'center' });
  doc.moveDown();

  groups.forEach((group) => {
    doc.fontSize(13).text(`Group ${group.groupNumber} | ${group.teeTime}`);
    doc.fontSize(11).text(group.players.join(', '));
    doc.moveDown(0.5);
  });

  doc.end();
  return await new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
}
