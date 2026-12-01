import Image from "next/image";
import type { CSSProperties } from "react";
import type { Photo as PhotoData } from "@/lib/invitation/schema";

/**
 * A responsive photograph from the invitation content. next/image generates
 * the sizes and modern formats, so a thumbnail never downloads the full file.
 *
 * `width` / `height` are the rendered CSS size the layout was designed for;
 * when `height` is omitted the image keeps its natural aspect ratio.
 */
export function Photo({
  photo,
  alt,
  width,
  height,
  sizes,
  className,
  style,
  loading = "lazy",
  preload = false,
  onLoad,
}: {
  photo: PhotoData | undefined;
  alt?: string;
  width: number;
  height?: number;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
  loading?: "lazy" | "eager";
  preload?: boolean;
  onLoad?: () => void;
}) {
  if (!photo) return null;
  return (
    <Image
      src={photo.src}
      alt={alt ?? photo.alt ?? ""}
      width={width}
      height={height ?? width}
      sizes={sizes ?? `${width}px`}
      className={className}
      style={height ? style : { height: "auto", ...style }}
      loading={preload ? undefined : loading}
      preload={preload}
      draggable={false}
      onLoad={onLoad}
    />
  );
}
