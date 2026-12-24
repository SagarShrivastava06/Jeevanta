"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export default function SafeImage({
  src,
  alt,
  className = "",
  fallbackLabel = "Jeevanta Healthcare",
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-sky-50 to-slate-200 px-6 text-center text-slate-600 ${className}`}
      >
        <ShieldCheck className="mb-2 h-8 w-8 text-sky-700" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-700">{fallbackLabel}</p>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
