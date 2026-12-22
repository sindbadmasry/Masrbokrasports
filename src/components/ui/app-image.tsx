import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";
import Image, { type ImageProps } from "next/image";
import { isOptimizable } from "@/lib/images";

/**
 * next/image wrapper: optimizes images from our storage, falls back to an
 * unoptimized image for SVGs and arbitrary external URLs entered by admins.
 */
export function AppImage({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) {
  return <Image src={withBasePath(src)} alt={alt} unoptimized={STATIC_PREVIEW || !isOptimizable(src)} {...props} />;
}
