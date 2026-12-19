import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "neivio-forms-next",
		compatibilityDate: "2026-12-19",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		observability: {
			enabled: true,
		},
	},
});
