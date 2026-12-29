import { jsPDF } from 'jspdf';
import { LEVELS } from '../components/incidents/dangerKinds';

const MARGIN = 16;
const BLUE = [29, 78, 216];
const INK = [15, 23, 42];
const GREY = [71, 85, 105];
const RED = [196, 18, 44];
const MM_PER_POINT = 25.4 / 72;
const LINE = 1.4;
// Sharp enough for print.
const PIXELS_PER_MM = 10;

const DRAWN_FONT = '"Plus Jakarta Sans", "Anek Bangla", "Noto Sans Bengali", "Nirmala UI", sans-serif';
const isPlain = (line) => /^[\x20-\x7e]*$/.test(line);
// Some older browsers cannot split into whole letters.
const lettersOf = (word) => (Intl.Segmenter ? [...new Intl.Segmenter().segment(word)].map(({ segment }) => segment) : [...word]);

const formatTime = (time) => {
  const date = new Date(time);
  return time && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : 'Not known';
};
const rgb = (color) => `rgb(${color.join(',')})`;

/** Lines that fit the width. A word longer than a line is split between letters. */
const wrap = (text, width, measure) => {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (measure(longer) <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const segment of lettersOf(word)) {
        if (line && measure(line + segment) > width) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
};

/**
 * Writes down the page and starts a new one when it is full. The PDF's own font has no Bangla letters, so such
 * text is drawn by the browser and put in as a picture; everything else stays real text.
 */
const makeWriter = (doc) => {
  const width = doc.internal.pageSize.getWidth();
  const bottom = doc.internal.pageSize.getHeight() - 20;
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  let y = MARGIN;

  const need = (height) => {
    if (y + height <= bottom) return;
    doc.addPage();
    y = MARGIN;
  };

  const setLook = ({ size, bold }) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);
    pen.font = `${bold ? 700 : 400} ${size * MM_PER_POINT * PIXELS_PER_MM}px ${DRAWN_FONT}`;
  };
  const measure = (line) => (isPlain(line) ? doc.getTextWidth(line) : pen.measureText(line).width / PIXELS_PER_MM);

  const drawLine = (line, { size, color, bold, link, x }) => {
    setLook({ size, bold });
    const height = size * MM_PER_POINT * LINE;
    need(height);
    const base = y + height * 0.72;
    if (isPlain(line)) {
      doc.setTextColor(...color);
      if (link) doc.textWithLink(line, x, base, { url: link });
      else doc.text(line, x, base);
    } else {
      canvas.width = Math.ceil(pen.measureText(line).width) + 2;
      canvas.height = Math.ceil(height * PIXELS_PER_MM);
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      setLook({ size, bold }); // a new canvas size clears it
      pen.fillStyle = rgb(color);
      pen.fillText(line, 0, canvas.height * 0.72);
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, canvas.width / PIXELS_PER_MM, height, undefined, 'FAST');
    }
    y += height;
  };

  const write = (value, { size = 10, color = INK, bold = false, link, x = MARGIN, gap = 0 } = {}) => {
    const text = String(value).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\r/g, '').trim();
    setLook({ size, bold });
    wrap(text, width - MARGIN - x, measure).forEach((line) => drawLine(line, { size, color, bold, link, x }));
    y += gap;
  };

  const rule = () => {
    doc.setDrawColor(203, 213, 225).line(MARGIN, y, width - MARGIN, y);
    y += 5;
  };

  /** A name on the left and its value beside it. */
  const field = (label, value, options) => {
    need(6);
    const top = y;
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GREY).text(label, MARGIN, top + 3.6);
    write(value, { ...options, x: MARGIN + 30, gap: 1 });
  };

  return { write, rule, field, need, space: (height) => { y += height; } };
};

const DOTS = '.'.repeat(60);

/**
 * One PDF with the chosen reports, newest first. It says only what is known: people wrote these reports, and
 * nobody has checked them. dangers: as useIncidents gives them. choice: what was chosen, in words.
 */
export const makePoliceReport = ({ dangers, madeBy, withPhotos, choice }) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const { write, rule, field, need, space } = makeWriter(doc);
  const serious = dangers.filter(({ level }) => level === 'high').length;

  doc.setFillColor(...BLUE).rect(0, 0, width, 4, 'F');
  write('Path Prohori', { size: 10, color: BLUE, bold: true, gap: 1 });
  write('Danger reports for police', { size: 20, bold: true, gap: 3 });
  field('Made on', formatTime(Date.now()));
  field('Made by', [madeBy?.name, madeBy?.phone || madeBy?.email].filter(Boolean).join(', ') || 'Not known');
  field('Chosen', choice.join(', '));
  field('Reports', `${dangers.length}, of which ${serious} serious`);
  space(2);
  write('People using the Path Prohori app wrote these reports. Path Prohori has not checked them. "Yes" and "No" count the app users who answered whether the danger is still there.', { size: 9, color: GREY, gap: 4 });

  dangers.forEach((danger, index) => {
    // A short report stays on one page.
    need(75);
    rule();
    write(`${index + 1}. ${danger.title || 'Danger'}`, { size: 13, bold: true, gap: 1 });
    field('Level', LEVELS[danger.level], { bold: true, color: danger.level === 'high' ? RED : INK });
    field('Reported', formatTime(danger.createdAt));
    field('Place', danger.locationName || 'Not named');
    if (danger.at) {
      const spot = danger.at.map((number) => number.toFixed(5)).join(', ');
      field('On the map', spot, { color: BLUE, link: `https://www.google.com/maps?q=${spot.replace(' ', '')}` });
    }
    if (danger.description?.trim()) field('What they wrote', danger.description);
    field('Still there?', `Yes ${danger.yes}, No ${danger.no}`);
    if (withPhotos) field('Photo', danger.imageUrl || 'None', danger.imageUrl ? { size: 9, color: BLUE, link: danger.imageUrl } : {});
    field('Report ID', danger._id, { size: 9, color: GREY });
    space(3);
  });

  need(58);
  rule();
  write('Received by', { size: 13, bold: true, gap: 3 });
  ['Name', 'Rank', 'Police station', 'Date and time', 'Signature'].forEach((label) => {
    field(label, DOTS, { color: GREY });
    space(3);
  });

  const pages = doc.getNumberOfPages();
  const foot = doc.internal.pageSize.getHeight() - 10;
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page).setFont('helvetica', 'normal').setFontSize(8).setTextColor(...GREY);
    doc.text('Path Prohori. Danger reports for police', MARGIN, foot);
    doc.text(`Page ${page} of ${pages}`, width - MARGIN, foot, { align: 'right' });
  }
  return doc;
};

export const savePoliceReport = async (options) => {
  // The Bangla font loads only once a page shows Bangla. Without it the phone's own font is used.
  await Promise.all(['400', '700'].map((weight) => document.fonts.load(`${weight} 16px "Anek Bangla"`, 'ক'))).catch(() => {});
  const doc = makePoliceReport(options);
  const day = new Intl.DateTimeFormat('en-CA').format(new Date());
  return doc.save(`path-prohori-police-report-${day}.pdf`, { returnPromise: true });
};

export default savePoliceReport;
