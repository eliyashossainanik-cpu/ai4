import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Grid3X3, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { DiagramElement, Lang, LiveSketchLesson } from '../types/lesson';

interface DiagramBoardProps {
  lesson: LiveSketchLesson;
  currentStepIndex: number;
  lang: Lang;
  replayNonce: number;
}

function getElementAnchor(el: DiagramElement): { x: number; y: number } {
  if (el.type === 'box') return { x: el.x + el.w, y: el.y + el.h / 2 };
  if (el.type === 'circle') return { x: el.cx + el.r, y: el.cy };
  if (el.type === 'ellipse') return { x: el.cx + el.rx * 0.72, y: el.cy - el.ry * 0.45 };
  if (el.type === 'arrow') return { x: el.x2, y: el.y2 };
  if (el.type === 'text') return { x: el.x, y: el.y };
  // Rough midpoint extracted from path M/L numbers
  const nums = el.d.match(/-?\d+(\.\d+)?/g);
  if (nums && nums.length >= 2) {
    return { x: Number(nums[0]), y: Number(nums[1]) };
  }
  return { x: 320, y: 200 };
}

function renderElement(
  el: DiagramElement,
  activeStepNum: number,
  highlightSet: Set<string>,
  idx: number,
  drawIndex: number,
  animActive: boolean,
) {
  const isVisible = el.step <= activeStepNum;
  if (!isVisible) return null;

  const isCurrentStepEl = el.step === activeStepNum;
  const isHighlighted = highlightSet.has(el.id) || isCurrentStepEl;
  const opacity = isHighlighted ? 1 : 0.78;
  const delayMs = isCurrentStepEl && animActive ? drawIndex * 180 : 0;

  const drawStyle: React.CSSProperties =
    isCurrentStepEl && animActive
      ? {
          strokeDasharray: 1,
          strokeDashoffset: 0,
          animation: `restart-draw-stroke 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms both`,
        }
      : {};

  const fadeStyle: React.CSSProperties = {
    opacity,
    transition: 'opacity 220ms ease',
    ...(isCurrentStepEl && animActive
      ? { animation: `restart-pop-in 380ms ease ${delayMs + 100}ms both` }
      : {}),
  };

  if (el.type === 'box') {
    const strokeW = el.strokeWidth ?? 2;
    return (
      <g key={`${el.id || idx}`} style={{ opacity }}>
        <rect
          x={el.x}
          y={el.y}
          width={el.w}
          height={el.h}
          rx={el.rx ?? 8}
          fill={el.fill ?? '#EFF6FF'}
          stroke={el.stroke ?? '#1D4ED8'}
          strokeWidth={isHighlighted ? strokeW + 0.5 : strokeW}
          pathLength={1}
          style={drawStyle}
        />
        {el.label && (
          <text
            x={el.x + el.w / 2}
            y={el.y + el.h / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fill={el.textColor ?? el.stroke ?? '#1C1917'}
            fontSize={el.fontSize ?? 14}
            fontWeight={600}
            className="select-none"
            style={fadeStyle}
          >
            {el.label}
          </text>
        )}
      </g>
    );
  }

  if (el.type === 'circle') {
    return (
      <g key={`${el.id || idx}`} style={{ opacity }}>
        <circle
          cx={el.cx}
          cy={el.cy}
          r={el.r}
          fill={el.fill ?? '#DBEAFE'}
          stroke={el.stroke ?? '#1D4ED8'}
          strokeWidth={el.strokeWidth ?? 2}
          pathLength={1}
          style={drawStyle}
        />
        {el.label && (
          <text
            x={el.cx}
            y={el.cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill={el.textColor ?? '#1C1917'}
            fontSize={el.fontSize ?? 12}
            fontWeight={600}
            className="select-none"
            style={fadeStyle}
          >
            {el.label}
          </text>
        )}
      </g>
    );
  }

  if (el.type === 'ellipse') {
    const transform = el.rotate ? `rotate(${el.rotate} ${el.cx} ${el.cy})` : undefined;
    return (
      <g key={`${el.id || idx}`} style={{ opacity }}>
        <ellipse
          cx={el.cx}
          cy={el.cy}
          rx={el.rx}
          ry={el.ry}
          transform={transform}
          fill={el.fill ?? 'none'}
          stroke={el.stroke ?? '#0284C7'}
          strokeWidth={el.strokeWidth ?? 2.2}
          strokeDasharray={el.dashed ? '6 4' : undefined}
          pathLength={el.dashed ? undefined : 1}
          style={el.dashed ? fadeStyle : drawStyle}
        />
      </g>
    );
  }

  if (el.type === 'path') {
    return (
      <g key={`${el.id || idx}`} style={{ opacity }}>
        <path
          d={el.d}
          fill={el.fill ?? 'none'}
          stroke={el.stroke ?? '#1D4ED8'}
          strokeWidth={el.strokeWidth ?? 2}
          strokeDasharray={el.dashed ? '6 4' : undefined}
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={el.dashed ? undefined : 1}
          style={el.dashed ? fadeStyle : drawStyle}
        />
        {el.label && el.labelX !== undefined && el.labelY !== undefined && (
          <text
            x={el.labelX}
            y={el.labelY}
            textAnchor="middle"
            dominantBaseline="central"
            fill={el.stroke ?? '#1C1917'}
            fontSize={13}
            fontWeight={600}
            style={fadeStyle}
          >
            {el.label}
          </text>
        )}
      </g>
    );
  }

  if (el.type === 'arrow') {
    const color = el.color ?? '#1D4ED8';
    const markerId = `arrow_${el.id || idx}_${color.replace('#', '')}`;
    const midX = (el.x1 + el.x2) / 2;
    const midY = (el.y1 + el.y2) / 2;
    return (
      <g key={`${el.id || idx}`} style={{ opacity }}>
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={color} />
          </marker>
        </defs>
        <line
          x1={el.x1}
          y1={el.y1}
          x2={el.x2}
          y2={el.y2}
          stroke={color}
          strokeWidth={el.strokeWidth ?? 2.3}
          strokeDasharray={el.dashed ? '6 4' : undefined}
          markerEnd={`url(#${markerId})`}
          pathLength={el.dashed ? undefined : 1}
          style={el.dashed ? fadeStyle : drawStyle}
        />
        {el.label && (
          <text
            x={midX}
            y={midY - 8}
            textAnchor="middle"
            fill={color}
            fontSize={12}
            fontWeight={600}
            className="select-none"
            style={fadeStyle}
          >
            {el.label}
          </text>
        )}
      </g>
    );
  }

  if (el.type === 'text') {
    const align = el.align ?? 'middle';
    const fontSize = el.fontSize ?? 14;
    const padX = 12;
    const visibleChars = el.text.replace(/[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]/g, '').length;
    const estWidth = Math.max(58, visibleChars * (fontSize * 0.6) + padX * 2);
    const boxH = fontSize + 14;
    const rectX =
      align === 'start' ? el.x - 6 : align === 'end' ? el.x - estWidth + 6 : el.x - estWidth / 2;
    const rectY = el.y - boxH / 2;
    const textX =
      align === 'start' ? rectX + estWidth / 2 : align === 'end' ? rectX + estWidth / 2 : el.x;

    return (
      <g key={`${el.id || idx}`} style={fadeStyle}>
        {el.boxed && (
          <rect
            x={rectX}
            y={rectY}
            width={estWidth}
            height={boxH}
            rx={6}
            fill={el.boxFill ?? '#FFFFFF'}
            stroke={el.boxStroke ?? '#CBD5E1'}
            strokeWidth={1.3}
          />
        )}
        <text
          x={el.boxed ? textX : el.x}
          y={el.y}
          textAnchor={el.boxed ? 'middle' : align}
          dominantBaseline="central"
          fill={el.color ?? '#1C1917'}
          fontSize={fontSize}
          fontWeight={el.weight === 'bold' ? 700 : el.weight === 'semibold' ? 600 : 400}
          className="select-none"
        >
          {el.text}
        </text>
      </g>
    );
  }

  return null;
}

export const DiagramBoard: React.FC<DiagramBoardProps> = ({
  lesson,
  currentStepIndex,
  lang,
  replayNonce,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [penState, setPenState] = useState<{ visible: boolean; x: number; y: number }>({
    visible: false,
    x: 320,
    y: 200,
  });

  const activeStep = lesson.steps[currentStepIndex] ?? lesson.steps[0];
  const activeStepNum = activeStep?.stepNumber ?? 1;
  const highlightSet = useMemo(
    () => new Set(activeStep?.highlightIds ?? []),
    [activeStep?.highlightIds],
  );

  // Elements drawn in the active step drive the animated marker pen cursor
  const activeStepElements = useMemo(
    () => lesson.diagram.elements.filter((el) => el.step === activeStepNum),
    [lesson.diagram.elements, activeStepNum],
  );

  useEffect(() => {
    if (activeStepElements.length === 0) {
      setPenState((p) => ({ ...p, visible: false }));
      return;
    }
    const timers: number[] = [];
    activeStepElements.forEach((el, idx) => {
      const anchor = getElementAnchor(el);
      const t = window.setTimeout(() => {
        setPenState({ visible: true, x: anchor.x, y: anchor.y });
      }, idx * 180);
      timers.push(t);
    });
    const hideTimer = window.setTimeout(() => {
      setPenState((p) => ({ ...p, visible: false }));
    }, activeStepElements.length * 180 + 700);
    timers.push(hideTimer);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activeStepElements, currentStepIndex, lesson.id, replayNonce]);

  const handleExportPng = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    // Strip pen marker from exported image
    const penEl = clone.querySelector('[data-pen-cursor="true"]');
    if (penEl) penEl.remove();
    const xml = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 800;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FBF8F1';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (showGrid) {
        ctx.strokeStyle = 'rgba(120, 108, 90, 0.12)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= 1280; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 800);
          ctx.stroke();
        }
        for (let y = 0; y <= 800; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(1280, y);
          ctx.stroke();
        }
      }
      ctx.drawImage(img, 0, 0, 1280, 800);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = `${lesson.topic.replace(/\s+/g, '_') || 'restart-ai-diagram'}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = url;
  };

  let drawCursor = 0;

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] ${
        showGrid ? 'whiteboard-grid' : 'bg-[#fbf8f1] dark:bg-[#161412]'
      }`}
      data-testid="diagram-board"
    >
      {/* Inline SVG Keyframes for crisp stroke-by-stroke drawing */}
      <style>{`
        @keyframes restart-draw-stroke {
          from { stroke-dashoffset: 1; opacity: 0.35; }
          to { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes restart-pop-in {
          from { opacity: 0; transform: translateY(3px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Non-overlapping top bar: formula tag + utility controls */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)]/70 bg-[var(--surface)]/85 px-2.5 py-1.5 backdrop-blur-xs">
        {lesson.formula ? (
          <div className="flex min-w-0 items-center gap-1.5 truncate text-xs">
            <span className="font-formula font-bold text-[#1d4ed8] dark:text-[#60a5fa] whitespace-nowrap">
              {lesson.formula.expr}
            </span>
            {lesson.formula.label && (
              <span className="truncate text-[var(--ink-muted)]">· {lesson.formula.label}</span>
            )}
          </div>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset zoom"
            onClick={() => setZoom(1)}
            className="font-formula rounded px-1 text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <span className="mx-0.5 h-3.5 w-px bg-[var(--border-hairline)]" />
          <button
            type="button"
            aria-label="Toggle grid"
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded p-1 transition-colors ${
              showGrid
                ? 'bg-[var(--surface-muted)] text-[var(--ink)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={lang === 'bn' ? 'ডায়াগ্রাম সেভ করো' : 'Export diagram PNG'}
            onClick={handleExportPng}
            className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Animated SVG Canvas */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <svg
          ref={svgRef}
          key={`${lesson.id}_${currentStepIndex}_${replayNonce}`}
          viewBox="0 0 640 400"
          className="h-full w-full select-none transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          role="img"
          aria-label={lesson.topic}
          preserveAspectRatio="xMidYMid meet"
        >
          {lesson.diagram.elements.map((el, idx) => {
            const isCur = el.step === activeStepNum;
            const node = renderElement(el, activeStepNum, highlightSet, idx, drawCursor, true);
            if (isCur) drawCursor++;
            return node;
          })}

          {/* Animated teacher marker pen nib gliding to newly drawn elements */}
          {penState.visible && (
            <g
              data-pen-cursor="true"
              style={{
                transform: `translate(${penState.x}px, ${penState.y}px)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                pointerEvents: 'none',
              }}
            >
              <circle cx={0} cy={0} r={8} fill="#B91C1C" opacity={0.18} />
              <circle cx={0} cy={0} r={3} fill="#B91C1C" />
              <g transform="translate(2, -2) rotate(-38)">
                <rect x={0} y={-4} width={22} height={8} rx={2} fill="#B91C1C" />
                <rect x={18} y={-4} width={5} height={8} rx={1} fill="#1C1917" />
                <polygon points="0,-4 -7,0 0,4" fill="#FDE68A" stroke="#1C1917" strokeWidth={0.8} />
                <polygon points="-4,-1.8 -7,0 -4,1.8" fill="#B91C1C" />
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

// Re-export icon reference used by parent toolbar
export { RotateCcw as RedrawIcon };
