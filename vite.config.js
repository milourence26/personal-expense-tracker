import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("@firebase/firestore") || id.includes("firebase/firestore")) {
            return "vendor-firestore";
          }
          if (id.includes("@firebase/auth") || id.includes("firebase/auth")) {
            return "vendor-firebase-auth";
          }
          if (id.includes("@firebase") || id.includes("firebase")) {
            return "vendor-firebase-core";
          }
          if (id.includes("chart.js") || id.includes("react-chartjs-2")) {
            return "vendor-charts";
          }
          if (id.includes("lucide-react")) {
            return "vendor-icons";
          }
          if (id.includes("react-dom") || id.includes("react")) {
            return "vendor-react";
          }
          return "vendor-misc";
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    globals: true,
    testTimeout: 30000,
    env: {
      VITE_FIREBASE_API_KEY: "",
      VITE_FIREBASE_AUTH_DOMAIN: "",
      VITE_FIREBASE_PROJECT_ID: "",
      VITE_FIREBASE_STORAGE_BUCKET: "",
      VITE_FIREBASE_MESSAGING_SENDER_ID: "",
      VITE_FIREBASE_APP_ID: "",
    },
  },
});
