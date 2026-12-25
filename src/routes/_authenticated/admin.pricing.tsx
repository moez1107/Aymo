import { createFileRoute } from "@tanstack/react-router";
import { PricingAdminConsole } from "@/components/admin/PricingAdminConsole";

export const Route = createFileRoute("/_authenticated/admin/pricing")({
  component: PricingAdminConsole,
});
