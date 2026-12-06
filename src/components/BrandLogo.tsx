import { useState } from "react";

interface BrandLogoProps {
  size?: "sm" | "md";
}

export function BrandLogo({ size = "md" }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap shrink-0 ${
          size === "sm" ? "text-base" : "text-xl"
        }`}
      >
        <span className="text-[#B84A00]">hu</span>
        <span className="text-[#2C6B8E]">ngr.ai</span>
      </span>
    );
  }

  const boxClass =
    size === "sm"
      ? "w-[88px] h-[30px]"
      : "w-[104px] h-[36px] sm:w-[116px] sm:h-[40px]";

  const imgSizeClass =
    size === "sm"
      ? "w-[114px] h-[114px]"
      : "w-[132px] h-[132px] sm:w-[144px] sm:h-[144px]";

  return (
    <span
      className={`relative inline-block overflow-hidden shrink-0 select-none ${boxClass}`}
    >
      <img
        src="/assets/aistudio/image_2ef2e3c4.jpeg"
        alt="hungr.ai"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`absolute max-w-none left-1/2 top-1/2 -translate-x-[54%] -translate-y-[50%] mix-blend-multiply pointer-events-none ${imgSizeClass}`}
      />
    </span>
  );
}
