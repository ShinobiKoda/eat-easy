"use client";

import { clsx } from "clsx";
import Image, { type ImageLoader, type ImageProps } from "next/image";
import { useState } from "react";

// TheMealDB serves each photo at fixed sizes, so we pick the smallest one that covers
// the requested width instead of sending it through the Next image optimiser.
const MEALDB_SIZES = [
  [150, "/small"],
  [350, "/medium"],
  [500, "/large"],
] as const;

const mealDbLoader: ImageLoader = ({ src, width }) => {
  const suffix = MEALDB_SIZES.find(([w]) => width <= w)?.[1] ?? "";
  return `${src}${suffix}`;
};

const isMealDb = (src: ImageProps["src"]) => typeof src === "string" && src.startsWith("https://www.themealdb.com/images/");

/**
 * next/image for food photos: TheMealDB photos use their own sizes, others go through the
 * optimiser. Fades in once loaded, so put it on a .skeleton (or bg-fill) container.
 */
export function DishImage({ className, onLoad, ...props }: ImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    // eslint-disable-next-line jsx-a11y/alt-text -- alt is passed through in props
    <Image
      {...props}
      loader={isMealDb(props.src) ? mealDbLoader : props.loader}
      data-loaded={loaded || undefined}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      className={clsx(className, "transition-[opacity,scale] duration-500", loaded ? "opacity-100" : "opacity-0")}
    />
  );
}
