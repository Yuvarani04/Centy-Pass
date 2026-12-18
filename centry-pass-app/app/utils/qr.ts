/**
 * Self-contained ISO/IEC 18004 QR Code encoder (Byte mode, EC Level M, Versions 1-10)
 * plus Canvas PNG export helpers for digital pass / QR downloads.
 */

import type { VisitorRecord } from "../data/arrivals";
import { getConfirmArrivalUrl } from "./api";

interface VersionSpec {
  version: number;
  size: number;
  totalCodewords: number;
  ecPerBlock: number;
  blocks: Array<{ count: number; dataCodewords: number }>;
  alignments: number[];
}

const VERSION_SPECS: VersionSpec[] = [
  {
    version: 1,
    size: 21,
    totalCodewords: 26,
    ecPerBlock: 10,
    blocks: [{ count: 1, dataCodewords: 16 }],
    alignments: [],
  },
  {
    version: 2,
    size: 25,
    totalCodewords: 44,
    ecPerBlock: 16,
    blocks: [{ count: 1, dataCodewords: 28 }],
    alignments: [6, 18],
  },
  {
    version: 3,
    size: 29,
    totalCodewords: 70,
    ecPerBlock: 26,
    blocks: [{ count: 1, dataCodewords: 44 }],
    alignments: [6, 22],
  },
  {
    version: 4,
    size: 33,
    totalCodewords: 100,
    ecPerBlock: 18,
    blocks: [{ count: 2, dataCodewords: 32 }],
    alignments: [6, 26],
  },
  {
    version: 5,
    size: 37,
    totalCodewords: 134,
    ecPerBlock: 24,
    blocks: [{ count: 2, dataCodewords: 43 }],
    alignments: [6, 30],
  },
  {
    version: 6,
    size: 41,
    totalCodewords: 172,
    ecPerBlock: 16,
    blocks: [{ count: 4, dataCodewords: 27 }],
    alignments: [6, 34],
  },
  {
    version: 7,
    size: 45,
    totalCodewords: 196,
    ecPerBlock: 18,
    blocks: [{ count: 4, dataCodewords: 31 }],
    alignments: [6, 22, 38],
  },
  {
    version: 8,
    size: 49,
    totalCodewords: 242,
    ecPerBlock: 22,
    blocks: [
      { count: 2, dataCodewords: 38 },
      { count: 2, dataCodewords: 39 },
    ],
    alignments: [6, 24, 42],
  },
  {
    version: 9,
    size: 53,
    totalCodewords: 292,
    ecPerBlock: 22,
    blocks: [
      { count: 3, dataCodewords: 36 },
      { count: 2, dataCodewords: 37 },
    ],
    alignments: [6, 26, 46],
  },
  {
    version: 10,
    size: 57,
    totalCodewords: 346,
    ecPerBlock: 26,
    blocks: [
      { count: 4, dataCodewords: 43 },
      { count: 1, dataCodewords: 44 },
    ],
    alignments: [6, 28, 50],
  },
];

// GF(256) with primitive polynomial 0x11D (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

function totalDataCodewords(spec: VersionSpec): number {
  return spec.blocks.reduce((sum, b) => sum + b.count * b.dataCodewords, 0);
}

function encodeBytes(text: string): Uint8Array {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text);
  }
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    out.push(text.charCodeAt(i) & 0xff);
  }
  return new Uint8Array(out);
}

function selectSpec(byteLength: number): VersionSpec {
  for (const spec of VERSION_SPECS) {
    const countBits = spec.version <= 9 ? 8 : 16;
    const capacityBits = totalDataCodewords(spec) * 8;
    const neededBits = 4 + countBits + byteLength * 8;
    if (neededBits <= capacityBits) {
      return spec;
    }
  }
  return VERSION_SPECS[VERSION_SPECS.length - 1];
}

function buildCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const dataCap = totalDataCodewords(spec);
  const countBits = spec.version <= 9 ? 8 : 16;
  const maxBytes = Math.floor((dataCap * 8 - 4 - countBits) / 8);
  const payload = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100)
  pushBits(0b0100, 4);
  pushBits(payload.length, countBits);
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i], 8);
  }

  // Terminator (up to 4 zeros)
  const capBits = dataCap * 8;
  const termLen = Math.min(4, capBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  // Pad codewords 0xEC, 0x11
  let padToggle = 0;
  while (bits.length < capBits) {
    pushBits(padToggle === 0 ? 0xec : 0x11, 8);
    padToggle ^= 1;
  }

  const dataBytes = new Uint8Array(dataCap);
  for (let i = 0; i < dataCap; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataBytes[i] = b;
  }

  // Split into RS blocks and interleave
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (const group of spec.blocks) {
    for (let c = 0; c < group.count; c++) {
      const block = dataBytes.slice(offset, offset + group.dataCodewords);
      offset += group.dataCodewords;
      dataBlocks.push(block);
      ecBlocks.push(rsRemainder(block, spec.ecPerBlock));
    }
  }

  const result = new Uint8Array(spec.totalCodewords);
  let idx = 0;
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) {
        result[idx++] = block[i];
      }
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result[idx++] = ec[i];
    }
  }
  return result;
}

function getFormatBits(maskPattern: number): number {
  // EC level M = 00
  const data = (0b00 << 3) | maskPattern;
  let rem = data << 10;
  const gen = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getVersionBits(version: number): number {
  let rem = version << 12;
  const gen = 0x1f25;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) {
      rem ^= gen << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function createMatrix(spec: VersionSpec): {
  modules: number[][];
  isFunction: boolean[][];
} {
  const n = spec.size;
  const modules = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const isFunction = Array.from({ length: n }, () =>
    Array<boolean>(n).fill(false)
  );

  const setFunc = (r: number, c: number, val: number) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      modules[r][c] = val;
      isFunction[r][c] = true;
    }
  };

  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const isDark =
          !inBorder &&
          (r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFunc(rr, cc, isDark ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFunc(6, i, i % 2 === 0 ? 1 : 0);
    setFunc(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Alignment patterns
  const pos = spec.alignments;
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      const r = pos[i];
      const c = pos[j];
      // Skip corners overlapping finders
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === pos.length - 1) ||
        (i === pos.length - 1 && j === 0)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isDark =
            Math.max(Math.abs(dr), Math.abs(dc)) === 2 ||
            (dr === 0 && dc === 0);
          setFunc(r + dr, c + dc, isDark ? 1 : 0);
        }
      }
    }
  }

  // Dark module
  setFunc(n - 8, 8, 1);

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = n - 8; i < n; i++) {
    isFunction[8][i] = true;
    isFunction[i][8] = true;
  }

  // Version info cells for V >= 7
  if (spec.version >= 7) {
    const vBits = getVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + n - 11;
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  return { modules, isFunction };
}

function applyMaskAndFormat(
  baseModules: number[][],
  isFunction: boolean[][],
  mask: number
): number[][] {
  const n = baseModules.length;
  const mat = baseModules.map((row) => [...row]);

  const maskFn = (r: number, c: number): boolean => {
    switch (mask) {
      case 0:
        return (r + c) % 2 === 0;
      case 1:
        return r % 2 === 0;
      case 2:
        return c % 3 === 0;
      case 3:
        return (r + c) % 3 === 0;
      case 4:
        return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5:
        return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6:
        return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default:
        return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!isFunction[r][c] && maskFn(r, c)) {
        mat[r][c] ^= 1;
      }
    }
  }

  const fmt = getFormatBits(mask);
  for (let i = 0; i < 15; i++) {
    const bit = (fmt >> i) & 1;
    // Vertical around top-left finder
    if (i < 6) mat[i][8] = bit;
    else if (i < 8) mat[i + 1][8] = bit;
    else mat[n - 15 + i][8] = bit;

    // Horizontal around top-left / top-right
    if (i < 8) mat[8][n - 1 - i] = bit;
    else if (i < 9) mat[8][15 - i] = bit;
    else mat[8][15 - i - 1] = bit;
  }

  return mat;
}

function penaltyScore(mat: number[][]): number {
  const n = mat.length;
  let score = 0;

  // Rule 1: 5+ consecutive same-colored modules in row/col
  for (let r = 0; r < n; r++) {
    let runColor = mat[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = mat[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (mat[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mat[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = mat[r][c];
      if (
        mat[r][c + 1] === v &&
        mat[r + 1][c] === v &&
        mat[r + 1][c + 1] === v
      ) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like pattern 1011101 with 4 zeros on either side
  const isPattern = (arr: number[], start: number): boolean => {
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    let m1 = true;
    let m2 = true;
    for (let k = 0; k < 11; k++) {
      if (arr[start + k] !== p1[k]) m1 = false;
      if (arr[start + k] !== p2[k]) m2 = false;
    }
    return m1 || m2;
  };

  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n - 11; c++) {
      if (isPattern(mat[r], c)) score += 40;
    }
  }
  for (let c = 0; c < n; c++) {
    const col = mat.map((row) => row[c]);
    for (let r = 0; r <= n - 11; r++) {
      if (isPattern(col, r)) score += 40;
    }
  }

  // Rule 4: dark module ratio
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c] === 1) dark++;
    }
  }
  const pct = (dark * 100) / (n * n);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  score += k * 10;

  return score;
}

export function generateQrMatrix(text: string): number[][] {
  const bytes = encodeBytes(text);
  const spec = selectSpec(bytes.length);
  const codewords = buildCodewords(bytes, spec);
  const { modules, isFunction } = createMatrix(spec);
  const n = spec.size;

  // Place codewords in zig-zag pattern
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < n; vert++) {
      const r = upward ? n - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunction[r][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          modules[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 masks and pick the lowest penalty
  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = modules;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = applyMaskAndFormat(modules, isFunction, mask);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }
  void bestMask;
  return bestMatrix;
}

export function buildPassQrPayload(
  visitor: Pick<VisitorRecord, "qrToken" | "ref">
): string {
  return getConfirmArrivalUrl(visitor);
}

export function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  matrix: number[][],
  x: number,
  y: number,
  sizePx: number,
  darkColor = "#0f172a",
  lightColor = "#ffffff"
) {
  const n = matrix.length;
  const quiet = 2;
  const total = n + quiet * 2;
  const cell = sizePx / total;

  ctx.fillStyle = lightColor;
  ctx.fillRect(x, y, sizePx, sizePx);

  ctx.fillStyle = darkColor;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] === 1) {
        const rx = x + (c + quiet) * cell;
        const ry = y + (r + quiet) * cell;
        ctx.fillRect(Math.floor(rx), Math.floor(ry), Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

export interface PassDownloadData {
  institutionName: string;
  ref: string;
  fullName: string;
  host: string;
  department?: string;
  purpose: string;
  visitDate: string;
  qrPayload: string;
  photoDataUrl?: string;
}

export async function downloadVisitorPassPng(data: PassDownloadData): Promise<void> {
  const canvas = document.createElement("canvas");
  const width = 720;
  const height = 980;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Card background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Subtle outer border
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Header bar (#1e3a8a)
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(0, 0, width, 128);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(data.institutionName, 40, 62);

  ctx.fillStyle = "#bfdbfe";
  ctx.font = "500 20px Inter, system-ui, sans-serif";
  ctx.fillText("Powered by Centry Pass · Digital Visitor Pass", 40, 98);

  // Photo or initials box
  const photoW = 148;
  const photoH = 168;
  const photoX = (width - photoW) / 2;
  const photoY = 160;

  if (data.photoDataUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = data.photoDataUrl!;
      });
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(photoX, photoY, photoW, photoH, 12);
      ctx.clip();
      ctx.drawImage(img, photoX, photoY, photoW, photoH);
      ctx.restore();
    } catch {
      drawInitialsBox(ctx, photoX, photoY, photoW, photoH, data.fullName);
    }
  } else {
    drawInitialsBox(ctx, photoX, photoY, photoW, photoH, data.fullName);
  }

  // Visitor Name
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "center";
  ctx.font = "bold 34px Inter, system-ui, sans-serif";
  ctx.fillText(data.fullName.toUpperCase(), width / 2, 378);

  // Ref & Date
  ctx.fillStyle = "#475569";
  ctx.font = "500 22px Inter, system-ui, sans-serif";
  ctx.fillText(`Ref ${data.ref} · ${data.visitDate}`, width / 2, 418);

  // Meeting host
  ctx.fillStyle = "#0f172a";
  ctx.font = "600 24px Inter, system-ui, sans-serif";
  ctx.fillText(
    data.department
      ? `Meeting: ${data.host} (${data.department})`
      : `Meeting: ${data.host}`,
    width / 2,
    458
  );

  // Purpose pill text
  ctx.fillStyle = "#1d4ed8";
  ctx.font = "500 19px Inter, system-ui, sans-serif";
  ctx.fillText(`Purpose: ${data.purpose}`, width / 2, 492);

  // QR Container
  const qrSize = 336;
  const qrX = (width - qrSize) / 2;
  const qrY = 524;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);

  const matrix = generateQrMatrix(data.qrPayload);
  drawQrOnCanvas(ctx, matrix, qrX, qrY, qrSize);

  // Footer instructions
  ctx.fillStyle = "#475569";
  ctx.font = "500 19px Inter, system-ui, sans-serif";
  ctx.fillText(
    "Scan QR at security gate · Valid for listed visit date",
    width / 2,
    924
  );

  const link = document.createElement("a");
  link.download = `centry-pass-${data.ref.toLowerCase()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function drawInitialsBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fullName: string
) {
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  ctx.fillStyle = "#334155";
  ctx.font = "bold 42px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(initials || "VP", x + w / 2, y + h / 2 + 14);
}
