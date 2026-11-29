import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "first-twelve",
		compatibilityDate: "2026-11-01",
		workersDev: true,
		domains: [
			"chess.goodbran.com",
		],
	},
});
