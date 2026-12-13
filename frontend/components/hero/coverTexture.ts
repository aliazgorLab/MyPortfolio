// Rows on the Contents sheet: [title, page, anchor id]. Built from the submissions.
export type Contents = [string, string, string][];
export type CoverProfile = { name: string; course: string; department: string; signature: string };

export async function drawCover(date: string, profile: CoverProfile) {
  const photo = new Image();
  photo.src = "/images/ali-photo.jpg";
  const portrait = photo.decode().then(() => photo, () => null);
  const css = getComputedStyle(document.documentElement);
  const family = (name: string) => css.getPropertyValue(name).trim();
  const sans = family("--font-instrument-sans");
  const mono = family("--font-jetbrains-mono");
  const pen = family("--font-caveat");
  await Promise.all([document.fonts.load(`550 80px ${sans}`), document.fonts.load(`400 18px ${mono}`), document.fonts.load(`600 75px ${pen}`, "✓A")]);
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = Math.round(canvas.width * Math.SQRT2);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, 800, 1132);
  ctx.fillStyle = "rgba(70,54,30,.045)";
  for (let i = 0; i < 55000; i++) ctx.fillRect(Math.random() * 800, Math.random() * 1132, .9, .9);
  ctx.fillStyle = "#111111";
  ctx.font = `550 74px ${sans}`;
  ctx.fillText("PORTFOLIO", 61, 209);
  ctx.strokeStyle = "#8a8880";
  ctx.lineWidth = 1.4;
  const image = await portrait;
  if (image) {
    const scale = Math.max(101 / image.naturalWidth, 133 / image.naturalHeight);
    const width = 101 / scale;
    const height = 133 / scale;
    ctx.save();
    ctx.filter = "grayscale(1) contrast(1.08)";
    ctx.drawImage(image, (image.naturalWidth - width) / 2, (image.naturalHeight - height) / 2, width, height, 637, 77, 101, 133);
    ctx.restore();
  }
  ctx.strokeRect(637, 77, 101, 133);
  ctx.fillRect(62, 245, 676, 2);
  ctx.save();
  ctx.translate(490, 151);
  ctx.rotate(-.19);
  ctx.fillStyle = "#E5322D";
  ctx.font = `600 75px ${pen}, cursive`;
  ctx.fillText("✓", 0, 0);
  ctx.restore();
  const fields = [
    ["Submitted by", profile.name], ["Course", profile.course],
    ["Department", profile.department], ["Submitted to", ""], ["Date", date],
  ];
  fields.forEach(([label, value], index) => {
    const y = 325 + index * 130;
    ctx.fillStyle = "#55534f";
    ctx.font = `400 20px ${mono}`;
    ctx.fillText(label.toUpperCase() + ":", 62, y);
    ctx.fillStyle = "#111111";
    ctx.font = `500 32px ${sans}`;
    ctx.fillText(value, 62, y + 51, 676);
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(62, y + 65);
    ctx.lineTo(738, y + 65);
    ctx.stroke();
  });
  ctx.font = `400 20px ${mono}`;
  ctx.fillStyle = "#55534f";
  ctx.fillText("Signature:", 62, 993);
  ctx.save();
  ctx.translate(64, 1061);
  ctx.rotate(-.06);
  ctx.font = `500 58px ${pen}`;
  ctx.fillStyle = "#111111";
  ctx.fillText(profile.signature, 0, 0);
  ctx.restore();
  ctx.font = `400 15px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("Page 1 of 1", 738, 1068);
  return canvas;
}

// Coordinates match the 800-unit print layout above. Restore just the recipient
// strip so typing never regenerates the grain, portrait or printed fields.
export const recipientLine = { left: 62, top: 720, width: 676, height: 58 };
export function writeRecipient(canvas: HTMLCanvasElement, base: HTMLCanvasElement, name: string) {
  const ctx = canvas.getContext("2d")!;
  const { left, top, width, height } = recipientLine;
  ctx.save();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.drawImage(base, left*2, top*2, width*2, height*2, left, top, width, height);
  ctx.font = `500 49px ${getComputedStyle(document.documentElement).getPropertyValue("--font-caveat")}`;
  ctx.fillStyle = "#111111";
  ctx.fillText(name, left, 764, width - 8);
  const caretX = left + Math.min(ctx.measureText(name).width, width - 8) + 3;
  ctx.restore();
  return caretX;
}

export function drawStamp() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = ctx.fillStyle = "#E5322D";
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 124);
  ctx.font = `700 84px ${getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains-mono")}`;
  ctx.textAlign = "center";
  ctx.fillText("RECEIVED", 256, 101, 460);
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 2200; i++) ctx.fillRect(Math.random()*512, Math.random()*140, 2, 2);
  return canvas;
}


const rowY = (i: number) => 375 + i * 111;
// Hit-test in the same 800-unit layout the rows are drawn in.
export function contentsRow(contents: Contents, x: number, y: number) {
  if (x < 50 || x > 750) return -1;
  return contents.findIndex((_, i) => y > rowY(i) - 48 && y < rowY(i) + 30);
}

function paper(tone: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = Math.round(1600 * Math.SQRT2);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, 800, 1132);
  ctx.fillStyle = "rgba(70,54,30,.045)";
  for (let i = 0; i < 55000; i++) ctx.fillRect(Math.random() * 800, Math.random() * 1132, .9, .9);
  return { canvas, ctx };
}

function reprint(target: HTMLCanvasElement, base: HTMLCanvasElement) {
  const ctx = target.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(base, 0, 0);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  return ctx;
}

const font = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name);

// The cover has already loaded all three typefaces before these sheets are drawn.
export function drawContents() {
  const { canvas, ctx } = paper("#F4F1EA");
  ctx.fillStyle = "#111111";
  ctx.font = `550 80px ${font("--font-instrument-sans")}`;
  ctx.fillText("Contents", 62, 200);
  ctx.fillRect(62, 244, 676, 2);
  ctx.translate(64, 1027); ctx.rotate(-.06);
  ctx.fillStyle = "#E5322D";
  ctx.font = `500 56px ${font("--font-caveat")}`;
  ctx.fillText("Start here →", 0, 0);
  return canvas;
}

export function writeContents(target: HTMLCanvasElement, base: HTMLCanvasElement, hovered: number, contents: Contents) {
  const ctx = reprint(target, base);
  const sans = font("--font-instrument-sans"), mono = font("--font-jetbrains-mono");
  contents.forEach(([title, page], i) => {
    const y = rowY(i), active = i === hovered;
    ctx.fillStyle = active ? "#E5322D" : "#111111";
    ctx.font = `400 22px ${mono}`;
    ctx.fillText(String(i + 1).padStart(2, "0"), 62, y);
    ctx.font = `500 36px ${sans}`;
    ctx.fillText(title, 119, y);
    const width = ctx.measureText(title).width;
    ctx.strokeStyle = "#68665e";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 6]);
    ctx.beginPath(); ctx.moveTo(131 + width, y - 2); ctx.lineTo(679, y - 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `400 30px ${mono}`;
    ctx.fillText(page, 692, y);
    if (active) {
      // A fixed wobble keeps the pen line stable while hovering.
      ctx.strokeStyle = "#E5322D";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(115, y + 13);
      ctx.bezierCurveTo(119 + width * .3, y + 7, 119 + width * .62, y + 18, 123 + width, y + 10);
      ctx.stroke();
    }
  });
}

export function drawCoverBack() {
  return paper("#E6E1D5").canvas;
}

export function writeNote(target: HTMLCanvasElement, base: HTMLCanvasElement, name: string) {
  const ctx = reprint(target, base);
  ctx.translate(96, 300);
  ctx.rotate(-.05);
  ctx.fillStyle = "#1E2A5A";
  ctx.font = `500 60px ${font("--font-caveat")}`;
  ctx.fillText(`Dear ${name},`, 0, 0, 620);
  ctx.fillText("thanks for opening my file.", 0, 78, 620);
  ctx.fillText("— Ali", 330, 182);
}
