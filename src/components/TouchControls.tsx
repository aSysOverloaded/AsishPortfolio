"use client";

import type { Action } from "@/game/input";

interface Props {
  onPress: (a: Action) => void;
  onRelease: (a: Action) => void;
}

export default function TouchControls({ onPress, onRelease }: Props) {
  const bind = (a: Action) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onPress(a);
    },
    onPointerUp: () => onRelease(a),
    onPointerCancel: () => onRelease(a),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="touch">
      <div className="touch-pad">
        <button type="button" aria-label="Left" {...bind("left")}>
          ◀
        </button>
        <button type="button" aria-label="Right" {...bind("right")}>
          ▶
        </button>
      </div>
      <div className="touch-pad">
        <button type="button" className="touch-small" aria-label="Slash" {...bind("attack")}>
          X
        </button>
        <button type="button" className="touch-jump" aria-label="Jump" {...bind("jump")}>
          ▲
        </button>
      </div>
    </div>
  );
}
