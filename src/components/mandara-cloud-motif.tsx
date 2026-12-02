/** Auspicious five-mound cloud stack — olive-taupe #6E6449, cream arch cut-outs on overlap. */
export function MandaraCloudMotif({
  className = "",
  opacity,
  fillOpacity = 0.55,
}: {
  className?: string;
  /** @deprecated use fillOpacity for olive #6E6449 only */
  opacity?: number;
  fillOpacity?: number;
}) {
  const cream = "#f4efe4";
  const fill = "#6E6449";
  const moundOpacity = opacity ?? fillOpacity;

  return (
    <svg viewBox="0 0 120 88" className={className} aria-hidden fill="none">
      {/* Bottom row */}
      <g>
        <Mound cx={34} cy={64} w={36} h={21} fill={fill} cream={cream} fillOpacity={moundOpacity} />
        <Mound cx={86} cy={64} w={36} h={21} fill={fill} cream={cream} fillOpacity={moundOpacity} />
      </g>
      {/* Middle row */}
      <g>
        <Mound cx={38} cy={40} w={38} h={23} fill={fill} cream={cream} fillOpacity={moundOpacity} />
        <Mound cx={82} cy={40} w={38} h={23} fill={fill} cream={cream} fillOpacity={moundOpacity} />
      </g>
      {/* Top */}
      <Mound cx={60} cy={21} w={42} h={25} fill={fill} cream={cream} showBaseCut={false} fillOpacity={moundOpacity} />
    </svg>
  );
}

function Mound({
  cx,
  cy,
  w,
  h,
  fill,
  cream,
  showBaseCut = true,
  fillOpacity = 0.55,
}: {
  cx: number;
  cy: number;
  w: number;
  h: number;
  fill: string;
  cream: string;
  showBaseCut?: boolean;
  fillOpacity?: number;
}) {
  const hw = w / 2;
  const lobe = w / 6;
  const top = cy - h;
  const scallop = [
    `M ${cx - hw} ${cy}`,
    `C ${cx - hw} ${top + h * 0.45} ${cx - lobe} ${top} ${cx} ${top + h * 0.08}`,
    `C ${cx + lobe} ${top} ${cx + hw} ${top + h * 0.45} ${cx + hw} ${cy}`,
    `L ${cx - hw} ${cy}`,
    "Z",
  ].join(" ");

  const inner = [
    `M ${cx - hw + 2} ${cy - 1.5}`,
    `C ${cx - hw + 3} ${top + h * 0.5} ${cx - lobe + 1} ${top + 2.5} ${cx} ${top + h * 0.12 + 2}`,
    `C ${cx + lobe - 1} ${top + 2.5} ${cx + hw - 3} ${top + h * 0.5} ${cx + hw - 2} ${cy - 1.5}`,
  ].join(" ");

  return (
    <g>
      <path d={scallop} fill={fill} fillOpacity={fillOpacity} />
      <path d={inner} stroke="#ffffff" strokeWidth="0.9" strokeLinecap="round" opacity="0.92" />
      {showBaseCut ? (
        <ellipse cx={cx} cy={cy + 1.5} rx={hw * 0.38} ry={hw * 0.22} fill={cream} />
      ) : null}
    </g>
  );
}