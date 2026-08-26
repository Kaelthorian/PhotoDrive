# Code audit

## Open technical debt

### Public upload endpoint abuse

The Apps Script web app must allow anonymous access for frictionless QR guests. `eventKey` is embedded in the public frontend, so it is only an accidental-traffic filter. A discovered deployment can be abused until it is disabled or rotated.

For a large or public event, place a backend with rate limiting and bot protection in front of Drive, use short-lived signed upload grants, and enforce per-device/per-event quotas. Do not add a CAPTCHA that sends guest photos or repository data to an unrelated service.

### Apps Script quotas and payload expansion

Base64 form submission increases transfer size by roughly one third, and Apps Script has execution and storage quotas. Browser compression and the 8 MB decoded limit reduce risk but do not guarantee capacity for high-volume events. Load-test with synthetic non-sensitive images before production use.

### Limited idempotency window

`CacheService` suppresses duplicate `requestId` values for six hours. Cache eviction or retries after that window can create duplicate files. Permanent idempotency would require durable request metadata.

### No background upload persistence

The queue exists only in the current page. Closing the tab before completion loses unsent photos. Persisting photo blobs in IndexedDB could improve resilience but increases privacy and cleanup responsibilities and should be introduced only with an explicit retention design.

### Image metadata

Canvas re-encoding usually removes EXIF metadata, which improves location privacy but also removes original capture metadata. This is intentional for the current guest-upload flow and should be documented if requirements change.

## No known temporary workarounds

The iframe transport is an intentional cross-origin design for a static GitHub Pages frontend, not a hidden dependency on permissive CORS behavior.
