import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "برهان | یادگیری تعاملی اثبات با Lean 4",
    short_name: "برهان",
    description:
      "پلتفرم فارسی و تعاملی یادگیری اثبات قضایای ریاضی و منطق صوری با Lean 4.",
    start_url: "/",
    display: "standalone",
    background_color: "#F2F5FA",
    theme_color: "#1E56C5",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
