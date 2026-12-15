# CI verification

The required `verify` job runs even if another job fails. It passes only when all
seven checks succeed. A failure, cancellation, or skipped prerequisite blocks a
merge. Both matrices finish the remaining jobs when one fails.

- Three independent jobs run the type checker, linter, and complete unit suite.
- One job builds the app, checks that output with `verify:static`, then runs
  `verify:container`. It checks runtime metadata, security headers, compression,
  cache policies, health, the manifest, the service worker, and a missing bundle
  against the read-only Nginx image.
- Three Ubuntu 24.04 jobs each install one Playwright engine and run all browser
  scenarios against a fresh production preview. Chromium, WebKit, and Firefox
  use separate runners. Tests within each job share one worker.

To repeat one browser check locally, install its Playwright browser and choose
the project. For example, to test WebKit, run the following commands.

```sh
npx playwright install webkit
TILTED_CROSS_BROWSER=1 npm run test:e2e -- --project=webkit --workers=1
```

Parallel jobs can reduce elapsed time when runners are available. They repeat
checkout and setup and may increase billed minutes. Compare queue delay, job
duration, total elapsed time, and billed minutes before claiming CI savings.

A separate workflow publishes the multi-architecture container on pushes to
`main` or matching tags. See [the publishing workflow](../.github/workflows/publish-container.yml)
for the triggers and repeated verification steps.
