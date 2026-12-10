import React, { useMemo } from 'react';

interface SampleUpiQrProps {
  upiId: string;
  payeeName: string;
  amount?: number;
  note?: string;
  size?: number;
}

/**
 * Generates a deterministic QR-style matrix SVG for sample UPI payments
 * (`upi://pay?pa=...&pn=...&am=...&cu=INR`) with standard finder patterns
 * and alignment markers so residents can visually scan or verify sample UPI info.
 */
export const SampleUpiQr: React.FC<SampleUpiQrProps> = ({
  upiId,
  payeeName,
  amount,
  note,
  size = 188,
}) => {
  const payload = useMemo(() => {
    const params = new URLSearchParams({
      pa: upiId,
      pn: payeeName,
      cu: 'INR',
    });
    if (amount && amount > 0) params.set('am', String(amount));
    if (note) params.set('tn', note);
    return `upi://pay?${params.toString()}`;
  }, [upiId, payeeName, amount, note]);

  const gridSize = 25;

  const cells = useMemo(() => {
    const matrix: boolean[][] = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => false)
    );

    const drawFinder = (startR: number, startC: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[startR + r][startC + c] = isOuter || isInner;
        }
      }
    };

    const inFinderZone = (r: number, c: number) => {
      if (r < 8 && c < 8) return true;
      if (r < 8 && c >= gridSize - 8) return true;
      if (r >= gridSize - 8 && c < 8) return true;
      if (r >= 16 && r <= 20 && c >= 16 && c <= 20) return true;
      return false;
    };

    drawFinder(0, 0);
    drawFinder(0, gridSize - 7);
    drawFinder(gridSize - 7, 0);

    // Alignment pattern at (18, 18)
    for (let r = 16; r <= 20; r++) {
      for (let c = 16; c <= 20; c++) {
        const isBorder = r === 16 || r === 20 || c === 16 || c === 20;
        const isCenter = r === 18 && c === 18;
        matrix[r][c] = isBorder || isCenter;
      }
    }

    // Timing lines
    for (let i = 8; i < gridSize - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Deterministic pseudo-hash of payload
    let seed = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      seed ^= payload.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (inFinderZone(r, c) || r === 6 || c === 6) continue;
        seed ^= (r * 31 + c * 17) & 0xff;
        seed = Math.imul(seed, 16777619);
        matrix[r][c] = ((seed >>> 16) & 1) === 1;
      }
    }

    return matrix;
  }, [payload]);

  const cellPx = 10;
  const padding = 16;
  const viewSize = gridSize * cellPx + padding * 2;

  return (
    <div className="inline-flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        role="img"
        aria-label={`Sample UPI QR code for ${upiId}`}
        className="rounded-lg bg-white"
      >
        <rect x="0" y="0" width={viewSize} height={viewSize} fill="#ffffff" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={padding + c * cellPx}
                y={padding + r * cellPx}
                width={cellPx}
                height={cellPx}
                rx={1.2}
                fill="#0f172a"
              />
            ) : null
          )
        )}
      </svg>
      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-indigo-700 uppercase">
        <span>Sample UPI QR</span>
        {amount ? <span className="font-mono text-slate-900">· ₹{amount}</span> : null}
      </div>
    </div>
  );
};
