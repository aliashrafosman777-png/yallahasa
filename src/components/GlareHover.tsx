import type { CSSProperties, ReactNode } from 'react';
import './GlareHover.css';

type Props = {
  children?: ReactNode;
  width?: string;
  height?: string;
  background?: string;
  borderRadius?: string;
  borderColor?: string;
  glareColor?: string;
  glareOpacity?: number;
  glareAngle?: number;
  glareSize?: number;
  transitionDuration?: number;
  playOnce?: boolean;
  className?: string;
  style?: CSSProperties;
};

function toRgba(glareColor: string, glareOpacity: number): string {
  const hex = glareColor.replace('#', '');
  if (/^[0-9A-Fa-f]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${glareOpacity})`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(hex)) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${glareOpacity})`;
  }
  return glareColor;
}

/** React Bits GlareHover — https://reactbits.dev/animations/glare-hover */
export function GlareHover({
  width = '100%',
  height = '100%',
  background = 'transparent',
  borderRadius = '1.15rem',
  borderColor = 'transparent',
  children,
  glareColor = '#ffffff',
  glareOpacity = 0.45,
  glareAngle = -45,
  glareSize = 220,
  transitionDuration = 650,
  playOnce = false,
  className = '',
  style = {},
}: Props) {
  const vars = {
    '--gh-width': width,
    '--gh-height': height,
    '--gh-bg': background,
    '--gh-br': borderRadius,
    '--gh-angle': `${glareAngle}deg`,
    '--gh-duration': `${transitionDuration}ms`,
    '--gh-size': `${glareSize}%`,
    '--gh-rgba': toRgba(glareColor, glareOpacity),
    '--gh-border': borderColor,
    ...style,
  } as CSSProperties;

  return (
    <div
      className={`glare-hover${playOnce ? ' glare-hover--play-once' : ''}${className ? ` ${className}` : ''}`}
      style={vars}
    >
      {children}
    </div>
  );
}

export default GlareHover;
