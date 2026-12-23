import type { Metadata } from "next";
import { FaqSection } from "@/components/faq-section";
import { PricingSection } from "@/components/pricing-section";
import { RoiCalculator } from "@/components/roi-calculator";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Pricing",
};

export default function PricingPage() {
  return (
    <div>
      <PricingSection showComparison />
      {siteConfig.features.roiCalculator && (
        <div className="border-t border-[var(--border-hairline)]">
          <RoiCalculator />
        </div>
      )}
      <div className="border-t border-[var(--border-hairline)]">
        <FaqSection />
      </div>
    </div>
  );
}
