import Image from "next/image";
import logoTransparent from "../../../public/images/LOGO PNG.png";
import logoWhiteBg from "../../../public/images/LOGO.png";
import logoLimeBg from "../../../public/images/LOGO2.png";
import chevronMark from "../../../public/images/Minimalist Double Chevron Arrow Logo.png";

export type BrandLogoVariant = "wordmark" | "wordmark-white" | "lime-card" | "mark";
export type BrandLogoTone = "light" | "dark";

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  className?: string;
  priority?: boolean;
  alt?: string;
}

/**
 * Renders the supplied RAFTER logo artwork from public/images/.
 */
export function BrandLogo({
  variant = "wordmark",
  tone = "light",
  className = "h-9 w-auto",
  priority = false,
  alt = "RAFTER",
}: BrandLogoProps) {
  if (variant === "mark") {
    return (
      <Image
        src={chevronMark}
        alt={alt}
        priority={priority}
        className={`shrink-0 object-contain ${tone === "dark" ? "brightness-0 invert" : ""} ${className}`.trim()}
      />
    );
  }

  if (variant === "lime-card") {
    return (
      <Image
        src={logoLimeBg}
        alt={alt}
        priority={priority}
        className={`shrink-0 rounded-2xl object-contain ${className}`.trim()}
      />
    );
  }

  if (variant === "wordmark-white") {
    return (
      <Image
        src={logoWhiteBg}
        alt={alt}
        priority={priority}
        className={`shrink-0 rounded-xl object-contain ${className}`.trim()}
      />
    );
  }

  return (
    <Image
      src={logoTransparent}
      alt={alt}
      priority={priority}
      className={`shrink-0 object-contain ${tone === "dark" ? "brightness-0 invert" : ""} ${className}`.trim()}
    />
  );
}
