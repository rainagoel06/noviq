'use client';
import { useState } from 'react';

/**
 * Interactive SVG Donut / Ring Chart for Sentiment Breakdown
 */
export function DonutChart({ data = [], centerLabel = '', centerValue = '' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  const radius = 70;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let accumulatedAngle = 0;

  const slices = data.map((item, i) => {
    const pct = item.value / total;
    const strokeDasharray = `${pct * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedAngle * circumference;
    accumulatedAngle += pct;

    const isHovered = hoveredIdx === i;

    return (
      <circle
        key={item.label || i}
        cx="100"
        cy="100"
        r={radius}
        fill="transparent"
        stroke={item.color}
        strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
        strokeDasharray={strokeDasharray}
        strokeDashoffset={strokeDashoffset}
        style={{
          transition: 'stroke-width 0.3s ease, filter 0.3s ease, opacity 0.3s ease',
          cursor: 'pointer',
          filter: isHovered ? `drop-shadow(0 0 8px ${item.color})` : 'none',
          opacity: hoveredIdx !== null && !isHovered ? 0.6 : 1,
        }}
        onMouseEnter={() => setHoveredIdx(i)}
        onMouseLeave={() => setHoveredIdx(null)}
      />
    );
  });

  const activeItem = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="chart-donut-wrapper">
      <div className="chart-svg-container">
        <svg viewBox="0 0 200 200" className="chart-svg">
          <defs>
            <filter id="glow-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Background track circle */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="transparent"
            stroke="#1A1F26"
            strokeWidth={strokeWidth}
          />

          {/* Rotated group so 0 deg starts at top (-90deg) */}
          <g transform="rotate(-90 100 100)" filter="url(#glow-shadow)">
            {slices}
          </g>

          {/* Center Text Readout */}
          <text x="100" y="93" textAnchor="middle" fill="#AEB6C2" fontSize="12" fontWeight="500">
            {activeItem ? activeItem.label : centerLabel}
          </text>
          <text x="100" y="116" textAnchor="middle" fill="#EDE9E1" fontSize="20" fontWeight="700">
            {activeItem ? `${activeItem.value}%` : centerValue}
          </text>
        </svg>
      </div>

      {/* Legend list */}
      <div className="chart-legend-grid">
        {data.map((item, i) => (
          <div
            key={item.label}
            className={`chart-legend-item ${hoveredIdx === i ? 'active' : ''}`}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <span className="chart-legend-dot" style={{ background: item.color, boxShadow: `0 0 8px ${item.color}88` }} />
            <span className="chart-legend-name">{item.label}</span>
            <b className="chart-legend-val">{item.value}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Semi-Circular Gauge Meter Chart for Readability & Complexity
 */
export function RadialGaugeChart({ score = 75, label = 'Readability', subtitle = 'Easy to Read' }) {
  const clampedScore = Math.min(100, Math.max(0, score));
  const radius = 65;
  const strokeWidth = 14;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength - (clampedScore / 100) * arcLength;

  // Gradient color based on score
  const color = clampedScore >= 70 ? '#2BB7AA' : clampedScore >= 45 ? '#3B82F6' : '#F59E0B';

  return (
    <div className="gauge-chart-container">
      <svg viewBox="0 0 160 105" className="gauge-svg">
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="50%" stopColor="#2BB7AA" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <filter id="gaugeGlow">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor={color} floodOpacity="0.5" />
          </filter>
        </defs>

        {/* Outer Track Arc */}
        <path
          d="M 15 90 A 65 65 0 0 1 145 90"
          fill="none"
          stroke="#1E2530"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Active Gradient Arc */}
        <path
          d="M 15 90 A 65 65 0 0 1 145 90"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={dashOffset}
          filter="url(#gaugeGlow)"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />

        {/* Score Display */}
        <text x="80" y="68" textAnchor="middle" fill="#EDE9E1" fontSize="24" fontWeight="800">
          {clampedScore}
        </text>
        <text x="80" y="85" textAnchor="middle" fill="#AEB6C2" fontSize="10" fontWeight="600" letterSpacing="0.05em">
          / 100 INDEX
        </text>
      </svg>
      <div className="gauge-info-box">
        <span className="gauge-label">{label}</span>
        <span className="gauge-badge" style={{ color, borderColor: `${color}44`, background: `${color}15` }}>
          {subtitle}
        </span>
      </div>
    </div>
  );
}

/**
 * Smooth Spline Area Chart (e.g., Readability or Word Flow progression)
 */
export function SmoothAreaChart({ data = [], height = 180 }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!data || data.length === 0) return null;

  const width = 500;
  const paddingY = 25;
  const paddingX = 30;

  const maxVal = Math.max(...data.map((d) => d.val), 100);
  const minVal = 0;

  const points = data.map((d, i) => {
    const x = paddingX + (i / Math.max(1, data.length - 1)) * (width - paddingX * 2);
    const y = height - paddingY - ((d.val - minVal) / (maxVal - minVal)) * (height - paddingY * 2);
    return { x, y, val: d.val, label: d.label };
  });

  // Construct SVG Path using smooth cubic bezier control points
  const dPath = points.reduce((acc, point, i, a) => {
    if (i === 0) return `M ${point.x},${point.y}`;
    const prev = a[i - 1];
    const cx1 = prev.x + (point.x - prev.x) / 2;
    const cy1 = prev.y;
    const cx2 = prev.x + (point.x - prev.x) / 2;
    const cy2 = point.y;
    return `${acc} C ${cx1},${cy1} ${cx2},${cy2} ${point.x},${point.y}`;
  }, '');

  const areaPath = `${dPath} L ${points[points.length - 1].x},${height - paddingY} L ${points[0].x},${height - paddingY} Z`;

  return (
    <div className="area-chart-box">
      <svg viewBox={`0 0 ${width} ${height}`} className="area-svg">
        <defs>
          <linearGradient id="areaGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2BB7AA" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2BB7AA" stopOpacity="0.0" />
          </linearGradient>
          <filter id="lineShadow">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#2BB7AA" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Horizontal Grid Lines */}
        {[0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = height - paddingY - ratio * (height - paddingY * 2);
          return (
            <line
              key={i}
              x1={paddingX}
              y1={y}
              x2={width - paddingX}
              y2={y}
              stroke="#242C37"
              strokeDasharray="4 4"
            />
          );
        })}

        {/* Filled Area */}
        <path d={areaPath} fill="url(#areaGlow)" />

        {/* Line */}
        <path
          d={dPath}
          fill="none"
          stroke="#2BB7AA"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#lineShadow)"
        />

        {/* Data Points */}
        {points.map((pt, i) => {
          const isSelected = hoveredIndex === i;
          return (
            <g key={i}>
              {/* Invisible touch target */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r="14"
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />

              {/* Point Circle */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? "6" : "4"}
                fill={isSelected ? "#FFFFFF" : "#2BB7AA"}
                stroke="#14171C"
                strokeWidth="2"
                style={{ transition: 'all 0.2s ease', cursor: 'pointer' }}
              />

              {/* X Axis Labels */}
              <text
                x={pt.x}
                y={height - 6}
                textAnchor="middle"
                fill={isSelected ? "#2BB7AA" : "#8E97A4"}
                fontSize="11"
                fontWeight={isSelected ? "600" : "400"}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Tooltip Overlay */}
      {hoveredIndex !== null && (
        <div
          className="chart-tooltip-bubble"
          style={{
            left: `${(points[hoveredIndex].x / width) * 100}%`,
            top: `${(points[hoveredIndex].y / height) * 100}%`,
          }}
        >
          <div className="tooltip-title">{points[hoveredIndex].label}</div>
          <div className="tooltip-val">{points[hoveredIndex].val} Score</div>
        </div>
      )}
    </div>
  );
}

/**
 * Radar / Spider Chart for Text Writing Style Attributes
 */
export function RadarChart({ data = [] }) {
  const size = 220;
  const center = size / 2;
  const radius = 80;
  const total = data.length || 6;

  const points = data.map((item, i) => {
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    const r = (item.value / 100) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);

    const labelR = radius + 22;
    const lx = center + labelR * Math.cos(angle);
    const ly = center + labelR * Math.sin(angle);

    return { x, y, lx, ly, value: item.value, key: item.label };
  });

  const polygonPath = points.map((p) => `${p.x},${p.y}`).join(' ');

  // Grid concentric polygons
  const gridLevels = [0.25, 0.5, 0.75, 1];

  return (
    <div className="radar-chart-container">
      <svg viewBox={`0 0 ${size} ${size}`} className="radar-svg">
        <defs>
          <linearGradient id="radarFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#2BB7AA" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Concentric Web Polygons */}
        {gridLevels.map((lvl) => {
          const gridPoints = data.map((_, i) => {
            const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
            const r = lvl * radius;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
          }).join(' ');

          return (
            <polygon
              key={lvl}
              points={gridPoints}
              fill="none"
              stroke="#262D38"
              strokeWidth="1"
              strokeDasharray={lvl === 1 ? 'none' : '2 2'}
            />
          );
        })}

        {/* Axes lines from center */}
        {data.map((_, i) => {
          const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
          const ax = center + radius * Math.cos(angle);
          const ay = center + radius * Math.sin(angle);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={ax}
              y2={ay}
              stroke="#262D38"
              strokeWidth="1"
            />
          );
        })}

        {/* Data Shape */}
        <polygon
          points={polygonPath}
          fill="url(#radarFill)"
          stroke="#3B82F6"
          strokeWidth="2.5"
          style={{ filter: 'drop-shadow(0 0 6px rgba(59, 130, 246, 0.4))' }}
        />

        {/* Data Point Circles */}
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#60A5FA"
            stroke="#14171C"
            strokeWidth="2"
          />
        ))}

        {/* Labels */}
        {points.map((p, i) => (
          <text
            key={i}
            x={p.lx}
            y={p.ly}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#AEB6C2"
            fontSize="10"
            fontWeight="500"
          >
            {p.key}
          </text>
        ))}
      </svg>
    </div>
  );
}

/**
 * Vertical Gradient Bar Chart with Animated Hover Tooltips
 */
export function VerticalBarChart({ data = [], height = 180 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const maxVal = Math.max(...data.map((d) => d.value), 10);

  return (
    <div className="v-barchart-container" style={{ height }}>
      <div className="v-barchart-grid">
        {data.map((item, i) => {
          const pct = Math.min(100, Math.round((item.value / maxVal) * 100));
          const isHovered = hoveredIdx === i;

          return (
            <div
              key={item.label || i}
              className="v-bar-col"
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="v-bar-track">
                <div
                  className="v-bar-fill"
                  style={{
                    height: `${pct}%`,
                    background: item.color || 'linear-gradient(180deg, #2BB7AA 0%, #14B8A6 100%)',
                    boxShadow: isHovered ? `0 0 14px ${item.color || '#2BB7AA'}` : 'none',
                  }}
                >
                  <span className="v-bar-val-badge">{item.value}</span>
                </div>
              </div>
              <span className={`v-bar-label ${isHovered ? 'active' : ''}`}>{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
