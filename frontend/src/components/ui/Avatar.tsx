"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  name: string;
  className?: string;
  textClassName?: string;
}

export function Avatar({
  src,
  name,
  className = "h-10 w-10",
  textClassName = "text-sm",
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#222222] font-bold text-white dark:bg-neutral-700",
        className,
        textClassName
      )}
    >
      {showImage ? (
        <img
          src={src!}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => {
            if (src) setFailedSrc(src);
          }}
        />
      ) : (
        <span>{(name || "U").trim().charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
