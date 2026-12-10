import Image from "next/image";

import { cn } from "@/lib/utils";

interface MascotProps {
  size?: number;
  className?: string;
  variant?: "full" | "face";
}

export function Mascot({
  size = 48,
  className,
  variant = "full",
}: MascotProps) {
  return (
    <Image
      src="/mascot-new.jpg"
      alt="인천대학교 마스코트 횃불이"
      width={size}
      height={size}
      quality={100}
      priority
      className={cn(
        "shrink-0 mix-blend-multiply",
        variant === "face"
          ? "rounded-full object-cover object-[50%_28%]"
          : "object-contain",
        className
      )}
    />
  );
}
