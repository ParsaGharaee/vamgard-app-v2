"use client";

import Image from "next/image";

const ASSET_ICONS: Record<string, { src: string; alt: string }> = {
  usd: { src: "/icons/US.png", alt: "دلار آمریکا" },
  gold18: { src: "/icons/Gold.png", alt: "طلای ۱۸ عیار" },
  coin: { src: "/icons/Coin.png", alt: "سکه امامی" },
};

function resolveAssetIcon(id: string) {
  if (ASSET_ICONS[id]) return ASSET_ICONS[id];
  if (id.includes("gold")) return ASSET_ICONS.gold18;
  if (id.includes("coin")) return ASSET_ICONS.coin;
  return null;
}

export function MarketAssetIcon({
  id,
  fallback,
  size = 22,
}: {
  id: string;
  fallback?: string;
  size?: number;
}) {
  const asset = resolveAssetIcon(id);

  if (asset) {
    return (
      <Image
        src={asset.src}
        alt={asset.alt}
        width={size}
        height={size}
        className="shrink-0 object-contain"
        style={{ width: size, height: size }}
      />
    );
  }

  return <span className="text-sm font-black text-brand">{fallback || "•"}</span>;
}