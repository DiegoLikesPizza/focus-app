import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',          // Erstellt statisches HTML (kein Node Server nötig!)
  basePath: '/focus-app',    // WICHTIG: Damit CSS/JS Pfade stimmen
  images: {
    unoptimized: true,       // Nötig für Static Export
  },
};

export default nextConfig;