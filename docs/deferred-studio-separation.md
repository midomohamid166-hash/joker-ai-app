# Deferred media and design studio

The source remains in this repository; no studio files or user data are deleted. Joker navigation no longer opens the design studio from Projects. Studio pages and gallery assets are excluded from the Joker Vercel upload by .vercelignore; this is a deployment exclusion, not a repository deletion.

## Inventory
- Pages: design-studio.html, design-gallery.html, media-studio.html, video-studio.html, cartoon-studio.html.
- Data/assets: design-gallery-catalog.json, assets/gallery-backgrounds/**.
- Tests: deferred-studio-tests/**, tests/design-gallery.browser.test.cjs, tests/design-studio.test.cjs, .github/scripts/{cartoon_studio_e2e,video_studio_e2e}.py, .github/workflows/{cartoon-studio-e2e,video-studio-e2e}.yml. Workflow files remain in Git and may still run under their existing triggers.
- Shared dependencies: joker-page-designs.js/css, joker-visual-presets.js/css, joker-shared-theme.js/css and other shared assets remain in Joker; inspect imports before extracting. api/media.js and existing media routes are retained pending dependency audit; do not remove shared endpoints or secrets. studio-engine.js serves program maker and stays in Joker.

## Deferred extraction (requires approval)
1. Inventory imports, API routes, runtime requirements and data schemas; preserve Git history and copy all studio-only files, assets, tests and requirements to a separate project.
2. Verify the independent app with its own build and tests, migrate user data only with explicit consent; do not copy secrets into source.
3. After user approval, remove only confirmed studio-only deployment dependencies and routes from Joker, without deleting the archived source. Verify direct studio URLs do not serve pages on the new Joker deployment; old immutable previews can still serve their original files. Shared media API routes are not excluded yet.
4. No main, merge, Production, promotion, paid action, or secret change. Preview and CI on the feature branch only.
