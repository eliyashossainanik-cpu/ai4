import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Download,
  Eraser,
  Highlighter,
  Minus,
  PenLine,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import type { Lang } from '../types/lesson';

interface WhiteboardCanvasProps {
  lang: Lang;
}

type DrawTool =
  | 'pen'
  | 'highlighter'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'text'
  | 'eraser';

type BgStyle = 'graph' | 'lined' | 'blank';

const COLORS = ['#1C1917', '#B91C1C', '#1D4ED8', '#0284C7', '#15803D', '#B45309', '#7C3AED'];

export const WhiteboardCanvas: React.FC<WhiteboardCanvasProps> = ({ lang }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);

  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState<string>('#1D4ED8');
  const [size, setSize] = useState<number>(3);
  const [bgStyle, setBgStyle] = useState<BgStyle>('graph');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string } | null>(null);

  const syncHistoryFlags = () => {
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
  };

  useEffect(() => {
    const base = canvasRef.current;
    const preview = previewCanvasRef.current;
    if (!base || !preview) return;
    const resize = () => {
      const parent = base.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(400, Math.floor(rect.width));
      const h = Math.max(380, Math.floor(rect.height));
      if (base.width === w && base.height === h) return;
      const baseCtx = base.getContext('2d', { willReadFrequently: true });
      const prev =
        base.width > 0 ? baseCtx?.getImageData(0, 0, base.width, base.height) : null;
      base.width = w;
      base.height = h;
      preview.width = w;
      preview.height = h;
      if (prev) baseCtx?.putImageData(prev, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    try {
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStackRef.current = [...undoStackRef.current.slice(-29), snap];
      redoStackRef.current = [];
      syncHistoryFlags();
    } catch {
      // Ignore tiny frame snapshot issues
    }
  };

  const drawShape = (
    ctx: CanvasRenderingContext2D,
    t: DrawTool,
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    strokeColor: string,
    lineWidth: number,
  ) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (t === 'line') {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (t === 'arrow') {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const angle = Math.atan2(dy, dx);
      const headLen = Math.max(11, lineWidth * 3.8);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(
        p2.x - headLen * Math.cos(angle - Math.PI / 6),
        p2.y - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        p2.x - headLen * Math.cos(angle + Math.PI / 6),
        p2.y - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fill();
    } else if (t === 'rect') {
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y);
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.stroke();
    } else if (t === 'circle') {
      const cx = (p1.x + p2.x) / 2;
      const cy = (p1.y + p2.y) / 2;
      const rx = Math.abs(p2.x - p1.x) / 2;
      const ry = Math.abs(p2.y - p1.y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getPoint(e);
    if (tool === 'text') {
      setTextDraft({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    pushUndoSnapshot();
    drawingRef.current = true;
    startPointRef.current = pt;
    lastPointRef.current = pt;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !startPointRef.current || !lastPointRef.current) return;
    const pt = getPoint(e);

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = Math.max(18, size * 5.5);
      } else if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = Math.max(14, size * 4);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = color;
        ctx.globalAlpha = 1;
        ctx.lineWidth = size;
      }
      const midX = (lastPointRef.current.x + pt.x) / 2;
      const midY = (lastPointRef.current.y + pt.y) / 2;
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.quadraticCurveTo(lastPointRef.current.x, lastPointRef.current.y, midX, midY);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      lastPointRef.current = pt;
      return;
    }

    // Live rubber-band preview for shapes on overlay canvas
    const pCanvas = previewCanvasRef.current;
    const pCtx = pCanvas?.getContext('2d');
    if (!pCanvas || !pCtx) return;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    drawShape(pCtx, tool, startPointRef.current, pt, color, size);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !startPointRef.current) return;
    const pt = getPoint(e);

    if (tool === 'line' || tool === 'arrow' || tool === 'rect' || tool === 'circle') {
      const baseCtx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
      const pCanvas = previewCanvasRef.current;
      const pCtx = pCanvas?.getContext('2d');
      if (baseCtx) {
        drawShape(baseCtx, tool, startPointRef.current, pt, color, size);
      }
      if (pCanvas && pCtx) {
        pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      }
    }

    drawingRef.current = false;
    startPointRef.current = null;
    lastPointRef.current = null;
    setStrokeCount((c) => c + 1);
  };

  const commitText = () => {
    if (!textDraft || !textDraft.value.trim()) {
      setTextDraft(null);
      return;
    }
    pushUndoSnapshot();
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.save();
      ctx.font = `600 ${Math.max(16, size * 4)}px "Plus Jakarta Sans", "Hind Siliguri", sans-serif`;
      ctx.fillStyle = color;
      ctx.textBaseline = 'top';
      ctx.fillText(textDraft.value.trim(), textDraft.x, textDraft.y);
      ctx.restore();
      setStrokeCount((c) => c + 1);
    }
    setTextDraft(null);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const prev = undoStackRef.current.pop();
    if (canvas && ctx && prev) {
      const cur = ctx.getImageData(0, 0, canvas.width, canvas.height);
      redoStackRef.current.push(cur);
      ctx.putImageData(prev, 0, 0);
      syncHistoryFlags();
      setStrokeCount((c) => Math.max(0, c - 1));
    }
  };

  const handleRedo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    const next = redoStackRef.current.pop();
    if (canvas && ctx && next) {
      const cur = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStackRef.current.push(cur);
      ctx.putImageData(next, 0, 0);
      syncHistoryFlags();
      setStrokeCount((c) => c + 1);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    pushUndoSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const merged = document.createElement('canvas');
    merged.width = canvas.width;
    merged.height = canvas.height;
    const mctx = merged.getContext('2d')!;
    mctx.fillStyle = '#FBF8F1';
    mctx.fillRect(0, 0, merged.width, merged.height);
    if (bgStyle === 'graph') {
      mctx.strokeStyle = 'rgba(120,108,90,0.14)';
      mctx.lineWidth = 1;
      for (let x = 0; x <= merged.width; x += 24) {
        mctx.beginPath();
        mctx.moveTo(x, 0);
        mctx.lineTo(x, merged.height);
        mctx.stroke();
      }
      for (let y = 0; y <= merged.height; y += 24) {
        mctx.beginPath();
        mctx.moveTo(0, y);
        mctx.lineTo(merged.width, y);
        mctx.stroke();
      }
    } else if (bgStyle === 'lined') {
      mctx.strokeStyle = 'rgba(120,108,90,0.18)';
      mctx.lineWidth = 1;
      for (let y = 40; y <= merged.height; y += 36) {
        mctx.beginPath();
        mctx.moveTo(0, y);
        mctx.lineTo(merged.width, y);
        mctx.stroke();
      }
    }
    mctx.drawImage(canvas, 0, 0);
    const link = document.createElement('a');
    link.download = 'restart-ai-whiteboard.png';
    link.href = merged.toDataURL('image/png');
    link.click();
  };

  const toolItems: Array<{ id: DrawTool; icon: React.ReactNode; bn: string; en: string }> = [
    { id: 'pen', icon: <PenLine className="h-3.5 w-3.5" />, bn: 'কলম', en: 'Pen' },
    { id: 'highlighter', icon: <Highlighter className="h-3.5 w-3.5" />, bn: 'হাইলাইট', en: 'Highlight' },
    { id: 'line', icon: <Minus className="h-3.5 w-3.5" />, bn: 'লাইন', en: 'Line' },
    { id: 'arrow', icon: <ArrowRight className="h-3.5 w-3.5" />, bn: 'তীর', en: 'Arrow' },
    { id: 'rect', icon: <Square className="h-3.5 w-3.5" />, bn: 'বক্স', en: 'Box' },
    { id: 'circle', icon: <Circle className="h-3.5 w-3.5" />, bn: 'বৃত্ত', en: 'Circle' },
    { id: 'text', icon: <Type className="h-3.5 w-3.5" />, bn: 'লেখা', en: 'Text' },
    { id: 'eraser', icon: <Eraser className="h-3.5 w-3.5" />, bn: 'ইরেজার', en: 'Erase' },
  ];

  const bgClass =
    bgStyle === 'graph'
      ? 'whiteboard-grid'
      : bgStyle === 'lined'
        ? 'notebook-backdrop'
        : 'bg-[#fbf8f1] dark:bg-[#161412]';

  return (
    <section className="mx-auto flex w-full max-w-[1220px] flex-col gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface)] p-4 shadow-sm">
      {/* Row 1: Title + Tools */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h2 className="text-base font-bold text-[var(--ink)]">
            {lang === 'bn' ? 'স্মার্ট হোয়াইটবোর্ড' : 'Smart Whiteboard'}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {lang === 'bn'
              ? 'কলম, তীর, বক্স, বৃত্ত বা লেখা যোগ করে ডায়াগ্রাম আঁকো ও PNG সেভ করো'
              : 'Sketch with pen, arrows, boxes, circles, or text labels and export as PNG'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
          {toolItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTextDraft(null);
                setTool(item.id);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tool === item.id
                  ? 'bg-[#1c1917] text-white dark:bg-[#f5f2eb] dark:text-[#1c1917]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{lang === 'bn' ? item.bn : item.en}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Row 2: Ink colors, thickness, background, undo/redo/clear/export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('pen');
                }}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  color === c && tool !== 'eraser'
                    ? 'scale-110 border-[var(--ink)]'
                    : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)]">
            <span>{lang === 'bn' ? 'পুরুত্ব' : 'Width'}:</span>
            <input
              type="range"
              min={1}
              max={10}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-20 accent-[#b91c1c]"
            />
            <span className="font-formula w-4 text-right">{size}</span>
          </label>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-muted)] p-0.5 text-xs">
            {(['graph', 'lined', 'blank'] as BgStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setBgStyle(style)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  bgStyle === style
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {style === 'graph'
                  ? lang === 'bn'
                    ? 'গ্রাফ'
                    : 'Grid'
                  : style === 'lined'
                    ? lang === 'bn'
                      ? 'লাইন'
                      : 'Lined'
                    : lang === 'bn'
                      ? 'ফাঁকা'
                      : 'Blank'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo"
            className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo"
            className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'মুছুন' : 'Clear'}
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg bg-[#b91c1c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#991b1b] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {lang === 'bn' ? 'PNG সেভ' : 'Save PNG'}
          </button>
        </div>
      </div>

      {/* Layered Base + Live Shape Preview Canvas */}
      <div
        className={`relative h-[500px] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] ${bgClass}`}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <canvas
          ref={previewCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`absolute inset-0 h-full w-full touch-none ${
            tool === 'text' ? 'cursor-text' : 'cursor-crosshair'
          }`}
        />

        {textDraft && (
          <input
            autoFocus
            type="text"
            value={textDraft.value}
            onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitText();
              if (e.key === 'Escape') setTextDraft(null);
            }}
            placeholder={lang === 'bn' ? 'লিখে Enter চাপো...' : 'Type & press Enter'}
            className="absolute z-20 min-w-[140px] rounded border border-[#b91c1c] bg-white/95 px-2 py-0.5 text-sm font-semibold text-[#1c1917] shadow-sm focus:outline-none"
            style={{
              left: `${(textDraft.x / (canvasRef.current?.width || 1)) * 100}%`,
              top: `${(textDraft.y / (canvasRef.current?.height || 1)) * 100}%`,
              color,
            }}
          />
        )}

        {strokeCount === 0 && !textDraft && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--ink-muted)]/70">
            {lang === 'bn'
              ? 'এখানে ক্লিক করে আঁকা শুরু করুন...'
              : 'Click and drag anywhere to start drawing...'}
          </div>
        )}
      </div>
    </section>
  );
};
