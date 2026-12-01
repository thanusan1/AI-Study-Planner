import React from "react";

export type LogoSize = "landing" | "auth" | "forgot-password" | "dashboard";

interface LogoProps {
  size?: LogoSize;
  className?: string;
}

const sizeClasses: Record<LogoSize, string> = {
  landing: "h-[38px] w-[150px] lg:h-[48px] lg:w-[190px]",
  auth: "h-[46px] w-[180px] lg:h-[54px] lg:w-[210px]",
  "forgot-password": "h-[40px] w-[160px] lg:h-[48px] lg:w-[190px]",
  dashboard: "h-[38px] w-[145px] lg:h-[44px] lg:w-[175px]",
};

export const Logo: React.FC<LogoProps> = ({
  size = "landing",
  className = "",
}) => (
  <img
    src="/ziczo-ai-logo.svg"
    alt="ZicZo AI"
    className={`block shrink-0 object-contain ${sizeClasses[size]} ${className}`}
    draggable={false}
  />
);
