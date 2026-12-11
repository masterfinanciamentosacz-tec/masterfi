import Image from "next/image";

export function Logo({ className = "", height = 32 }: { className?: string; height?: number }) {
  const width = Math.round((1572 / 255) * height);
  return (
    <Image
      src="/logo.png"
      alt="Master Assessoria Imobiliária"
      width={width}
      height={height}
      priority
      unoptimized
      className={className}
    />
  );
}
