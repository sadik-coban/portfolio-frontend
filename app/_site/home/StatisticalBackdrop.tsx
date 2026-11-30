"use client";

import { useEffect, useMemo, useState } from 'react';

interface CurveSpec {
    mean: number;
    sigma: number;
    amplitude: number;
    stroke: string;
    strokeWidth: number;
    opacity: number;
    fill?: string;
}

const W = 1440;
const BASE_Y = 472;

function gaussian(x: number, mean: number, sigma: number) {
    const z = (x - mean) / sigma;
    return Math.exp(-0.5 * z * z);
}

function buildCurvePath(spec: CurveSpec, closeArea = false) {
    const step = 12;
    const pts: string[] = [];
    for (let x = 0; x <= W; x += step) {
        const y = BASE_Y - spec.amplitude * gaussian(x, spec.mean, spec.sigma);
        pts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(1)}`);
    }
    if (closeArea) {
        pts.push(`L${W},${BASE_Y} L0,${BASE_Y} Z`);
    }
    return pts.join(' ');
}

const CURVES: CurveSpec[] = [
    // Left-flank prior density
    { mean: 210, sigma: 165, amplitude: 240, stroke: '#047857', strokeWidth: 1.25, opacity: 0.24, fill: 'url(#stat-emerald-fade)' },
    // Right-flank posterior / shifted mixture
    { mean: 1210, sigma: 175, amplitude: 275, stroke: '#047857', strokeWidth: 1.25, opacity: 0.26, fill: 'url(#stat-emerald-fade)' },
    // Secondary broad tail
    { mean: 350, sigma: 230, amplitude: 145, stroke: '#b8b4aa', strokeWidth: 1, opacity: 0.45 },
    // Right secondary tail
    { mean: 1080, sigma: 220, amplitude: 160, stroke: '#b8b4aa', strokeWidth: 1, opacity: 0.45 },
];

// Deterministic confidence-interval whiskers & residual ticks concentrated in the outer flanks
const WHISKERS = [
    { x: 118, y: 205, half: 22 },
    { x: 164, y: 168, half: 28 },
    { x: 214, y: 138, half: 19 },
    { x: 268, y: 268, half: 24 },
    { x: 312, y: 318, half: 18 },
    { x: 1126, y: 310, half: 20 },
    { x: 1172, y: 222, half: 26 },
    { x: 1218, y: 152, half: 22 },
    { x: 1270, y: 190, half: 29 },
    { x: 1324, y: 274, half: 17 },
];

const QUANTILE_X = [110, 210, 350, 1080, 1210, 1320];

export function StatisticalBackdrop() {
    const [offset, setOffset] = useState({ x: 0, y: 0 });

    const paths = useMemo(
        () =>
            CURVES.map((c) => ({
                line: buildCurvePath(c, false),
                area: c.fill ? buildCurvePath(c, true) : null,
                spec: c,
            })),
        [],
    );

    useEffect(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fine = window.matchMedia('(pointer: fine)').matches;
        if (reduced || !fine) return;

        let raf = 0;
        const onMove = (e: MouseEvent) => {
            const nx = (e.clientX / window.innerWidth - 0.5) * 16;
            const ny = (e.clientY / window.innerHeight - 0.5) * 10;
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => setOffset({ x: -nx, y: -ny }));
        };
        window.addEventListener('mousemove', onMove, { passive: true });
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('mousemove', onMove);
        };
    }, []);

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        >
            <svg
                viewBox="0 0 1440 560"
                preserveAspectRatio="xMidYMid slice"
                className="h-full w-full transition-transform duration-300 ease-out"
                style={{ transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0) scale(1.03)` }}
            >
                <defs>
                    <linearGradient id="stat-emerald-fade" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#047857" stopOpacity="0.11" />
                        <stop offset="100%" stopColor="#047857" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* Subtle axis baseline & tick marks */}
                <line x1="40" y1={BASE_Y} x2="1400" y2={BASE_Y} stroke="#dedad1" strokeWidth="1" />
                {Array.from({ length: 28 }, (_, i) => {
                    const tx = 60 + i * 48;
                    return <line key={tx} x1={tx} y1={BASE_Y} x2={tx} y2={BASE_Y + 5} stroke="#d6d2c8" strokeWidth="1" />;
                })}

                {/* Dashed quantile verticals on outer flanks */}
                {QUANTILE_X.map((qx) => (
                    <line
                        key={qx}
                        x1={qx}
                        y1={110}
                        x2={qx}
                        y2={BASE_Y}
                        stroke="#dad6cc"
                        strokeWidth="1"
                        strokeDasharray="3 5"
                    />
                ))}

                {/* Density fills & curves */}
                {paths.map(({ line, area, spec }, idx) => (
                    <g key={idx}>
                        {area && <path d={area} fill={spec.fill} />}
                        <path
                            d={line}
                            fill="none"
                            stroke={spec.stroke}
                            strokeWidth={spec.strokeWidth}
                            strokeOpacity={spec.opacity}
                        />
                    </g>
                ))}

                {/* Confidence interval whiskers on left/right margins */}
                {WHISKERS.map((w) => (
                    <g key={`${w.x}-${w.y}`} opacity="0.48">
                        <line x1={w.x - w.half} y1={w.y} x2={w.x + w.half} y2={w.y} stroke="#8f8c83" strokeWidth="1" />
                        <line x1={w.x - w.half} y1={w.y - 3} x2={w.x - w.half} y2={w.y + 3} stroke="#8f8c83" strokeWidth="1" />
                        <line x1={w.x + w.half} y1={w.y - 3} x2={w.x + w.half} y2={w.y + 3} stroke="#8f8c83" strokeWidth="1" />
                        <circle cx={w.x} cy={w.y} r="2.6" fill="#047857" fillOpacity="0.55" />
                    </g>
                ))}
            </svg>

            {/* Center paper vignette keeping headline + bio ultra-crisp */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'radial-gradient(ellipse 46% 62% at 50% 48%, rgba(247,246,243,0.92) 0%, rgba(247,246,243,0.72) 55%, rgba(247,246,243,0.08) 100%)',
                }}
            />
        </div>
    );
}
