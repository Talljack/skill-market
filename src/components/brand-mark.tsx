import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "h-6 w-6 text-xs rounded-md" : "h-7 w-7 text-sm rounded-lg";

  if (siteConfig.brand.icon.type === "image" && siteConfig.brand.icon.imageUrl) {
    return (
      <img
        src={siteConfig.brand.icon.imageUrl}
        alt={siteConfig.brand.name}
        className={cn(dim, "object-cover shrink-0")}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        dim,
        "flex shrink-0 items-center justify-center bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold",
      )}
    >
      {siteConfig.brand.icon.letter || siteConfig.brand.name.slice(0, 1)}
    </span>
  );
}
