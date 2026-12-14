import type { CSSProperties } from "react";
import { glyphs } from "./glyphs";

export type { IconName } from "./iconNames";

export type GlyphName = keyof typeof glyphs;

const columns = 8;
const names = Object.keys(glyphs);
const rows = Math.ceil(names.length / columns);

// Each cell is a transparent PNG mask, so focus, disabled and dark states use currentColor.
export function Icon({ name, size = 20, style, className }: {
  name: GlyphName;
  size?: number;
  style?: CSSProperties;
  className?: string;
}) {
  const index = names.indexOf(name);
  return (
    <i
      aria-hidden="true"
      className={className ? "ui-icon " + className : "ui-icon"}
      style={{
        width: size, height: size,
        maskSize: columns * 100 + "% " + rows * 100 + "%",
        maskPosition: index % columns * 100 / (columns - 1) + "% " + Math.floor(index / columns) * 100 / (rows - 1) + "%",
        ...style,
      }}
    />
  );
}
