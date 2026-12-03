# LifeStorm 2 Atlas workflow

These rules apply only to this project (`s92225/lifestorm2-atlas`).

- After completing and testing a website change, commit and push the scoped source changes to the existing private GitHub repository. Verify the remote commit and report it. Do this even for preview-only changes unless the user specifically asks not to sync that change.
- Sync source code, site content data, relevant tests, and source documentation only. Never commit original game or guide images, generated map tiles, raw community exports, visitor feedback, personal files, credentials, NAS details, or local deployment bundles and receipts.
- Keep unrelated work out of the commit. Confirm the intended remote and check the staged files before pushing; never force-push.
- GitHub sync does not deploy the site. Deploy to the NAS only when requested, and update the public changelog for a release.
