/**
 * Interactive SVG Temperature Chart for Cold-Chain Monitoring
 * Displays safe WHO bounds (2.0°C - 8.0°C), critical thresholds,
 * excursion highlights, and hover crosshair with tabular numerals.
 */

import React, { useState, useMemo } from 'react';
import { TemperatureReading } from '../../types';

interface TemperatureChartProps {
  readings: TemperatureReading[];
  deviceName: string;
  minSafe?: number;
  maxSafe?: number;
  criticalLow?: number;
  criticalHigh?: number;
  height?: number;
}

export const TemperatureChart: React.FC<TemperatureChartProps> = ({
  readings,
  deviceName,
  minSafe = 2.0,
  maxSafe = 8.0,
  criticalLow = -1.0,
  criticalHigh = 10.0,
  height = 320,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Filter out invalid sensor fault readings for the line plot, but keep index reference
  const validReadings = useMemo(() => {
    return readings.filter(r => r.temperature !== null && !isNaN(r.temperature));
  }, [readings]);

  // Compute scale boundaries
  const { minTemp, maxTemp, startTime, endTime } = useMemo(() => {
    if (validReadings.length === 0) {
      return { minTemp: -2, maxTemp: 14, startTime: Date.now() - 60000, endTime: Date.now() };
    }
    const temps = validReadings.map(r => r.temperature as number);
    const minRecorded = Math.min(...temps, criticalLow - 1);
    const maxRecorded = Math.max(...temps, criticalHigh + 1);
    const minT = Math.floor(minRecorded - 1);
    const maxT = Math.ceil(maxRecorded + 1);

    const sTime = validReadings[0].timestamp;
    const eTime = validReadings[validReadings.length - 1].timestamp;
    return { 
      minTemp: Math.min(-3, minT), 
      maxTemp: Math.max(13, maxT), 
      startTime: sTime, 
      endTime: Math.max(sTime + 1000, eTime) 
    };
  }, [validReadings, criticalLow, criticalHigh]);

  const padding = { top: 24, right: 36, bottom: 40, left: 48 };
  const svgWidth = 800; // viewBox width for responsive scaling

  const plotWidth = svgWidth - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const getY = (temp: number) => {
    const ratio = (temp - minTemp) / (maxTemp - minTemp || 1);
    return padding.top + plotHeight - (ratio * plotHeight);
  };

  const getX = (timestamp: number) => {
    const ratio = (timestamp - startTime) / (endTime - startTime || 1);
    return padding.left + (ratio * plotWidth);
  };

  // Generate SVG path for line
  const linePath = useMemo(() => {
    if (validReadings.length === 0) return '';
    return validReadings.map((r, i) => {
      const x = getX(r.timestamp);
      const y = getY(r.temperature as number);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  }, [validReadings, minTemp, maxTemp, startTime, endTime]);

  // Safe zone rectangle
  const safeZoneTop = getY(maxSafe);
  const safeZoneBottom = getY(minSafe);
  const safeZoneHeight = Math.max(0, safeZoneBottom - safeZoneTop);

  // Y-axis tick marks
  const yTicks = useMemo(() => {
    const ticks = [];
    const step = 2;
    for (let t = Math.ceil(minTemp / step) * step; t <= maxTemp; t += step) {
      ticks.push(t);
    }
    return ticks;
  }, [minTemp, maxTemp]);

  // X-axis time marks
  const xTicks = useMemo(() => {
    if (validReadings.length < 2) return [];
    const count = 5;
    const step = (endTime - startTime) / count;
    const ticks = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(startTime + i * step);
    }
    return ticks;
  }, [startTime, endTime, validReadings]);

  const activeReading = hoverIndex !== null && validReadings[hoverIndex] ? validReadings[hoverIndex] : null;

  return (
    <div className="relative w-full overflow-hidden select-none">
      <svg
        viewBox={`0 0 ${svgWidth} ${height}`}
        className="w-full h-auto overflow-visible font-sans"
        style={{ maxHeight: height }}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id="safeZoneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>

        {/* Background Grid */}
        {yTicks.map(tick => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padding.left}
                y1={y}
                x2={svgWidth - padding.right}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                className="text-[11px] fill-slate-400 font-mono tabular-nums"
              >
                {tick}°C
              </text>
            </g>
          );
        })}

        {/* Safe Operational Zone (2.0°C to 8.0°C) */}
        <rect
          x={padding.left}
          y={safeZoneTop}
          width={plotWidth}
          height={safeZoneHeight}
          fill="url(#safeZoneGrad)"
          stroke="#10b981"
          strokeWidth="1"
          strokeOpacity="0.3"
        />
        <text
          x={svgWidth - padding.right - 8}
          y={safeZoneTop + 14}
          textAnchor="end"
          className="text-[10px] fill-emerald-600 font-semibold uppercase tracking-wider"
        >
          WHO Safe Zone ({minSafe}°C - {maxSafe}°C)
        </text>

        {/* Critical High Threshold Line */}
        <line
          x1={padding.left}
          y1={getY(criticalHigh)}
          x2={svgWidth - padding.right}
          y2={getY(criticalHigh)}
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <text
          x={padding.left + 8}
          y={getY(criticalHigh) - 4}
          className="text-[10px] fill-red-600 font-semibold"
        >
          Critical High (+{criticalHigh}°C)
        </text>

        {/* Critical Low Threshold Line */}
        <line
          x1={padding.left}
          y1={getY(criticalLow)}
          x2={svgWidth - padding.right}
          y2={getY(criticalLow)}
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <text
          x={padding.left + 8}
          y={getY(criticalLow) - 4}
          className="text-[10px] fill-red-600 font-semibold"
        >
          Critical Low ({criticalLow}°C)
        </text>

        {/* Temperature History Line */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#lineGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Individual Telemetry Points with Excursion Color Coding */}
        {validReadings.map((r, i) => {
          const temp = r.temperature as number;
          const x = getX(r.timestamp);
          const y = getY(temp);
          const isCrit = temp > criticalHigh || temp < criticalLow;
          const isWarn = temp > maxSafe || temp < minSafe;
          const color = isCrit ? '#ef4444' : isWarn ? '#f59e0b' : '#3b82f6';
          const rSize = isCrit ? 4.5 : isWarn ? 3.5 : 2;

          return (
            <circle
              key={r.id}
              cx={x}
              cy={y}
              r={hoverIndex === i ? rSize + 2 : rSize}
              fill={color}
              stroke="#ffffff"
              strokeWidth={hoverIndex === i ? 2 : 1}
              className="cursor-pointer transition-all duration-100"
              onMouseEnter={() => setHoverIndex(i)}
            />
          );
        })}

        {/* Hover Crosshair & Vertical Guide */}
        {activeReading && (
          <g>
            <line
              x1={getX(activeReading.timestamp)}
              y1={padding.top}
              x2={getX(activeReading.timestamp)}
              y2={height - padding.bottom}
              stroke="#64748b"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={getX(activeReading.timestamp)}
              cy={getY(activeReading.temperature as number)}
              r="6"
              fill="#2563eb"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}

        {/* X-Axis Time Ticks */}
        {xTicks.map((ts, i) => {
          const x = getX(ts);
          const timeStr = new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          return (
            <g key={i}>
              <line
                x1={x}
                y1={height - padding.bottom}
                x2={x}
                y2={height - padding.bottom + 5}
                stroke="#cbd5e1"
              />
              <text
                x={x}
                y={height - padding.bottom + 18}
                textAnchor="middle"
                className="text-[10px] fill-slate-400 font-mono tabular-nums"
              >
                {timeStr}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip Box */}
      {activeReading && (
        <div
          className="absolute z-20 pointer-events-none bg-slate-900 text-white rounded-lg px-3 py-2 text-xs shadow-xl border border-slate-700/60 transition-transform duration-75"
          style={{
            left: `${Math.min(svgWidth - 140, Math.max(10, (getX(activeReading.timestamp) / svgWidth) * 100))}%`,
            top: '8px',
          }}
        >
          <div className="font-semibold text-slate-100 flex items-center justify-between gap-4">
            <span>{new Date(activeReading.timestamp).toLocaleTimeString()}</span>
            <span className={`font-mono font-bold tabular-nums ${
              (activeReading.temperature as number) > maxSafe || (activeReading.temperature as number) < minSafe 
                ? 'text-amber-400' 
                : 'text-emerald-400'
            }`}>
              {(activeReading.temperature as number).toFixed(2)}°C
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
            <span>Door: {activeReading.doorOpen ? 'Open ⚠️' : 'Closed'}</span>
            <span>·</span>
            <span>Power: {activeReading.powerStatus === 'MAINS_AC' ? 'Mains' : 'Battery'}</span>
          </div>
        </div>
      )}

      {validReadings.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 text-slate-400 text-sm font-medium">
          No valid telemetry samples logged yet
        </div>
      )}
    </div>
  );
};
