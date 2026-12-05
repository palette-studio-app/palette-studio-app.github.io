# Security policy

## Supported version

The live site at **https://pstudio.dpdns.org/** is continuously deployed from `main`. Only the current deployment is supported.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**.
3. Include the affected URL, browser, reproduction steps and impact.

Please do not open a public issue for a suspected vulnerability, and do not include personal data, real client images or private palette exports in a report. A minimal synthetic example is enough.

Reports are reviewed on a best-effort basis. Confirmed issues are fixed on `main` and deployed through GitHub Pages.

## Scope

Palette Studio is a static, client-side application. Relevant areas include:

- Cross-site scripting through URL fragments, saved library data or imported backup files.
- Service-worker cache poisoning or unintended cross-origin requests.
- Exposure of locally stored palettes, projects or imported images.
- Incorrect security headers or mixed-content loading on the live domain.

The following are generally out of scope:

- Missing headers that GitHub Pages cannot set.
- Reports that require a compromised browser, extension or device.
- Denial-of-service through deliberately huge local files.
- Issues in third-party browsers or operating systems.

## Data handling

The application has no backend, accounts, analytics or uploads. Palettes, preferences and imported images stay in the browser. Security reports should never contain real user data.
