"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Package,
  Layers,
  Wrench,
  Paintbrush,
  Boxes,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
  priority?: boolean;
}

function renderCategoryIcon(category?: string) {
  const cat = (category || "").toLowerCase();
  if (cat.includes("cat") || cat.includes("finishing")) {
    return <Paintbrush className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
  }
  if (cat.includes("pipa") || cat.includes("sanitari") || cat.includes("listrik")) {
    return <Zap className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
  }
  if (cat.includes("batu") || cat.includes("semen") || cat.includes("pasir")) {
    return <Layers className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
  }
  if (cat.includes("alat") || cat.includes("besi") || cat.includes("baut")) {
    return <Wrench className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
  }
  if (cat.includes("kayu") || cat.includes("atap")) {
    return <Boxes className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
  }
  return <Package className="w-8 h-8 stroke-[1.5] mb-1 opacity-70" />;
}

export function ProductImage({
  src,
  alt,
  category,
  className,
  priority = false,
}: ProductImageProps) {
  const [imageError, setImageError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const hasValidImage = Boolean(src && !imageError);

  return (
    <div
      className={cn(
        "relative w-full aspect-4/3 overflow-hidden rounded-xl bg-slate-100/80 border border-slate-200/50 flex items-center justify-center transition-colors group-hover:border-slate-300/80",
        className
      )}
    >
      {hasValidImage ? (
        <>
          {!isLoaded && (
            <div className="absolute inset-0 bg-slate-200/60 animate-pulse" />
          )}
          <Image
            src={src!}
            alt={alt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            className={cn(
              "object-cover transition-all duration-300 group-hover:scale-105",
              isLoaded ? "opacity-100" : "opacity-0"
            )}
            onLoad={() => setIsLoaded(true)}
            onError={() => setImageError(true)}
          />
        </>
      ) : (
        <div className="flex flex-col items-center justify-center p-3 text-slate-400 group-hover:text-slate-500 transition-colors">
          {renderCategoryIcon(category)}
        </div>
      )}
    </div>
  );
}
