import { useId } from "react";
import type { DeviceKind } from "@estrato/content";

/**
 * Siluetas de la colección, dibujadas a mano en SVG (sin marcas ni recursos de terceros).
 * - `lit`: el dispositivo ya construido, en aluminio y con la pantalla encendida.
 * - En penumbra: los que vendrán. Cuerpo casi negro, solo un filo de luz en el canto y un
 *   resplandor brasa en el suelo, como si estuvieran esperando en el estudio con la luz apagada.
 */
export function DeviceSilhouette({ kind, lit = false }: { kind: DeviceKind; lit?: boolean }) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = (k: string) => `${raw}-${k}`;
  const url = (k: string) => `url(#${g(k)})`;
  const body = { fill: url("body"), stroke: url("rim"), strokeWidth: 1.1, strokeLinejoin: "round" as const };
  const face = { fill: url("face"), stroke: url("rim"), strokeWidth: 0.8, strokeLinejoin: "round" as const };
  const glass = { fill: url("glass"), stroke: lit ? "rgb(0 0 0 / 0.35)" : "rgb(255 255 255 / 0.06)", strokeWidth: 0.6 };
  const detail = { fill: "none", stroke: lit ? "rgb(0 0 0 / 0.22)" : "rgb(255 255 255 / 0.09)", strokeWidth: 0.9, strokeLinecap: "round" as const };
  const ember = lit ? "#E07A4F" : "rgb(224 122 79 / 0.55)";

  return (
    <svg viewBox="0 0 200 130" className="device-art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={g("body")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit ? "#E9EAE9" : "#33363A"} />
          <stop offset="1" stopColor={lit ? "#A9ACAF" : "#121315"} />
        </linearGradient>
        <linearGradient id={g("face")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={lit ? "#C4C6C7" : "#1E2023"} />
          <stop offset="1" stopColor={lit ? "#8C8F92" : "#0A0B0C"} />
        </linearGradient>
        <linearGradient id={g("rim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={lit ? 0.9 : 0.5} />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity={lit ? 0.25 : 0.04} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={lit ? 0.1 : 0} />
        </linearGradient>
        <linearGradient id={g("glass")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={lit ? "#3B4046" : "#101113"} />
          <stop offset="0.5" stopColor={lit ? "#24272B" : "#0B0C0D"} />
          <stop offset="1" stopColor={lit ? "#17191C" : "#070808"} />
        </linearGradient>
        <radialGradient id={g("floor")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={lit ? "#000000" : "#E07A4F"} stopOpacity={lit ? 0.28 : 0.2} />
          <stop offset="1" stopColor={lit ? "#000000" : "#E07A4F"} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="116" rx="82" ry="9" fill={url("floor")} />
      <Shape kind={kind} body={body} face={face} glass={glass} detail={detail} ember={ember} lit={lit} />
    </svg>
  );
}

type Paint = Record<string, string | number>;
type ShapeProps = { kind: DeviceKind; body: Paint; face: Paint; glass: Paint; detail: Paint; ember: string; lit: boolean };

function Shape({ kind, body, face, glass, detail, ember, lit }: ShapeProps) {
  switch (kind) {
    case "portatil":
      return (
        <g>
          <path d="M60 12 H140 Q145 12 145 17 L147 78 H53 L55 17 Q55 12 60 12 Z" {...body} />
          <path d="M61 18 H139 L141 72 H59 Z" {...glass} />
          {lit ? (
            <>
              <path d="M66 26 H96 V46 H66 Z" fill="rgb(255 255 255 / 0.08)" />
              <path d="M101 26 H120 V36 H101 Z" fill="rgb(255 255 255 / 0.06)" />
              <circle cx="108" cy="52" r="2.2" fill={ember} />
              <circle cx="108" cy="52" r="6" fill={ember} opacity="0.18" />
            </>
          ) : null}
          <path d="M53 78 H147 L177 101 Q179 104 174 104 H26 Q21 104 23 101 Z" {...body} />
          <path d="M70 82 H130 L141 93 H59 Z" {...detail} />
          <path d="M87 95 H113 L115 101 H85 Z" {...detail} />
          <path d="M23 104 H177 V107 Q177 110 173 110 H27 Q23 110 23 107 Z" {...face} />
        </g>
      );
    case "movil":
      return (
        <g>
          <rect x="84" y="9" width="40" height="98" rx="9" {...face} transform="translate(4 2)" />
          <rect x="80" y="8" width="40" height="98" rx="9" {...body} />
          <rect x="85" y="14" width="17" height="25" rx="6" {...face} />
          <circle cx="93.5" cy="21" r="4" {...glass} />
          <circle cx="93.5" cy="32" r="4" {...glass} />
          <circle cx="99.5" cy="26.5" r="1.2" fill={ember} opacity={lit ? 1 : 0.7} />
          <path d="M120 34 V46" {...detail} strokeWidth="1.6" />
        </g>
      );
    case "sobremesa":
      return (
        <g>
          <path d="M122 16 L148 7 V98 L122 108 Z" {...face} />
          <path d="M76 16 L102 7 H148 L122 16 Z" {...face} />
          <rect x="76" y="16" width="46" height="92" rx="2.5" {...body} />
          <circle cx="99" cy="27" r="3" {...detail} />
          <circle cx="99" cy="27" r="1" fill={ember} />
          <path d="M84 38 H114" {...detail} />
          {[70, 75, 80, 85, 90, 95, 100].map((y) => (
            <path key={y} d={`M84 ${y} H114`} {...detail} />
          ))}
          <path d="M129 30 L141 26 M129 36 L141 32 M129 42 L141 38" {...detail} />
        </g>
      );
    case "tableta":
      return (
        <g>
          <rect x="38" y="24" width="128" height="86" rx="10" {...face} transform="translate(3 3)" />
          <rect x="36" y="20" width="128" height="86" rx="10" {...body} />
          <rect x="43" y="27" width="114" height="72" rx="4" {...glass} />
          <path d="M60 27 L44 60" stroke="rgb(255 255 255 / 0.05)" strokeWidth="10" />
          <circle cx="100" cy="23.5" r="1" fill={ember} />
        </g>
      );
    case "consola":
      return (
        <g>
          <rect x="22" y="40" width="156" height="62" rx="27" {...face} transform="translate(0 4)" />
          <rect x="22" y="36" width="156" height="62" rx="27" {...body} />
          <rect x="62" y="42" width="76" height="48" rx="3" {...glass} />
          <circle cx="44" cy="56" r="8.5" {...face} />
          <circle cx="44" cy="56" r="4.5" {...detail} />
          <circle cx="156" cy="76" r="8.5" {...face} />
          <circle cx="156" cy="76" r="4.5" {...detail} />
          <path d="M44 72 V86 M37 79 H51" {...detail} strokeWidth="3" />
          {[
            [156, 46],
            [149, 53],
            [163, 53],
            [156, 60],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" {...detail} />
          ))}
          <path d="M40 34 Q52 28 64 32 M136 32 Q148 28 160 34" {...detail} strokeWidth="2" />
          <circle cx="100" cy="94" r="1" fill={ember} />
        </g>
      );
    case "reloj":
      return (
        <g transform="translate(13 7) scale(0.87)">
          <rect x="83" y="4" width="34" height="32" rx="5" {...face} />
          <rect x="83" y="94" width="34" height="32" rx="5" {...face} />
          {[10, 16, 22].map((y) => (
            <path key={y} d={`M89 ${y} H111`} {...detail} />
          ))}
          <rect x="70" y="26" width="60" height="78" rx="17" {...body} />
          <rect x="76" y="32" width="48" height="66" rx="12" {...glass} />
          <rect x="129" y="50" width="6" height="13" rx="2.5" {...face} />
          <rect x="130" y="70" width="4" height="10" rx="2" {...face} />
          <circle cx="100" cy="65" r="1.2" fill={ember} />
        </g>
      );
    case "auriculares":
      return (
        <g>
          <rect x="66" y="50" width="68" height="56" rx="22" {...face} transform="translate(2 3)" />
          <rect x="66" y="50" width="68" height="56" rx="22" {...body} />
          <path d="M67 68 H133" {...detail} />
          <circle cx="100" cy="84" r="1.6" fill={ember} />
          <g transform="rotate(-14 38 52)">
            <rect x="34" y="56" width="9" height="34" rx="4.5" {...body} />
            <ellipse cx="38" cy="50" rx="12" ry="11" {...body} />
            <ellipse cx="34" cy="49" rx="5" ry="4.5" {...glass} />
          </g>
          <g transform="rotate(14 162 52)">
            <rect x="157" y="56" width="9" height="34" rx="4.5" {...body} />
            <ellipse cx="162" cy="50" rx="12" ry="11" {...body} />
            <ellipse cx="166" cy="49" rx="5" ry="4.5" {...glass} />
          </g>
        </g>
      );
    case "grafica":
      return (
        <g>
          <path d="M20 44 L160 30 L184 44 L44 58 Z" {...face} />
          <path d="M44 58 L184 44 V74 L44 88 Z" {...face} />
          <path d="M20 44 L44 58 V88 L20 74 Z" {...body} />
          <path d="M20 44 L160 30 L184 44 L44 58 Z" {...body} />
          <ellipse cx="78" cy="45" rx="22" ry="8" {...glass} />
          <ellipse cx="78" cy="45" rx="6" ry="2.2" {...face} />
          <ellipse cx="132" cy="39.5" rx="22" ry="8" {...glass} />
          <ellipse cx="132" cy="39.5" rx="6" ry="2.2" {...face} />
          <path d="M60 80 L120 74 M60 84 L120 78" {...detail} />
          <path d="M70 88 L140 81 V85 L70 92 Z" fill={lit ? "#C9A227" : "rgb(201 162 39 / 0.35)"} opacity="0.8" />
          <path d="M14 40 L20 44 V82 L14 78 Z" {...face} />
          <circle cx="102" cy="70" r="1.2" fill={ember} />
        </g>
      );
    case "placa-base":
      return (
        <g>
          <path d="M100 8 L182 52 L100 96 L18 52 Z" {...face} transform="translate(0 5)" />
          <path d="M100 8 L182 52 L100 96 L18 52 Z" {...body} />
          <path d="M92 34 L112 45 L96 54 L76 43 Z" {...glass} />
          <path d="M94 38 L106 44.6 L96 50 L84 43.4 Z" {...detail} />
          <path d="M120 30 L156 49 M124 28 L160 47" {...detail} strokeWidth="2.2" />
          <path d="M58 52 L96 72 M50 56 L88 76" {...detail} strokeWidth="2.2" />
          <path d="M40 44 L60 33 L72 39 L52 50 Z" {...face} />
          <path d="M112 66 L126 58 L136 63 L122 71 Z" {...face} />
          <circle cx="129" cy="62" r="1.2" fill={ember} />
        </g>
      );
    case "consola-sobremesa":
      return (
        <g>
          <path d="M70 108 H130 L124 114 H76 Z" {...face} />
          <path d="M118 12 L132 7 V103 L118 108 Z" {...face} />
          <rect x="80" y="12" width="38" height="96" rx="4" {...body} />
          <path d="M86 12 Q99 60 86 108" {...detail} />
          <path d="M112 12 Q99 60 112 108" {...detail} />
          <rect x="95" y="20" width="8" height="2" rx="1" {...detail} />
          <path d="M92 98 H106" {...detail} strokeWidth="1.4" />
          <circle cx="99" cy="92" r="1.3" fill={ember} />
          <path d="M122 30 L129 27.5 M122 36 L129 33.5 M122 42 L129 39.5" {...detail} />
        </g>
      );
    case "monitor":
      return (
        <g>
          <path d="M82 112 H118 L124 118 H76 Z" {...face} />
          <rect x="95" y="80" width="10" height="33" rx="2" {...face} />
          <rect x="24" y="14" width="152" height="86" rx="4" {...face} transform="translate(2 2)" />
          <rect x="24" y="14" width="152" height="86" rx="4" {...body} />
          <rect x="28" y="18" width="144" height="74" rx="1.5" {...glass} />
          {lit ? null : <path d="M58 18 L36 60" stroke="rgb(255 255 255 / 0.04)" strokeWidth="14" />}
          <circle cx="100" cy="96" r="1.1" fill={ember} />
        </g>
      );
    case "router":
      return (
        <g>
          {[
            [50, -12],
            [82, -4],
            [118, 4],
            [150, 12],
          ].map(([x, a]) => (
            <rect key={x} x={x! - 3.5} y="14" width="7" height="62" rx="3.5" {...face} transform={`rotate(${a} ${x} 74)`} />
          ))}
          <path d="M40 70 H160 L174 84 H26 Z" {...body} />
          <path d="M26 84 H174 V100 Q174 107 167 107 H33 Q26 107 26 100 Z" {...face} />
          {[46, 54, 62, 70, 78].map((x, i) => (
            <circle key={x} cx={x} cy="95" r="1.4" fill={i === 0 ? ember : lit ? "rgb(0 0 0 / 0.3)" : "rgb(255 255 255 / 0.1)"} />
          ))}
          <path d="M120 95 H160" {...detail} />
        </g>
      );
  }
}
