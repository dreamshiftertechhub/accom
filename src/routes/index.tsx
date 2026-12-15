import { createFileRoute } from "@tanstack/react-router";
import { StayPage } from "@/components/stay-page";

export const Route = createFileRoute("/")({
  component: StayPage,
});
