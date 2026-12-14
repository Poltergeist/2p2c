/**
 * Tailwind classes per Block type. Class names stay literal so Tailwind's
 * source scan picks them up.
 */
import type { BlockType } from "../domain/meal";

export const BLOCK_BG: Record<BlockType, string> = {
  P: "bg-block-p",
  C: "bg-block-c",
  F: "bg-block-f",
  V: "bg-block-v",
  S: "bg-block-s",
};

export const BLOCK_BORDER: Record<BlockType, string> = {
  P: "border-block-p",
  C: "border-block-c",
  F: "border-block-f",
  V: "border-block-v",
  S: "border-block-s",
};
