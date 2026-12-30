# Payload CMS 3.83.0 → 3.97.0: security fixes and upgrade-affecting changes

Baseline: `payload` 3.83.0 (the version pinned in `package.json`). Target: 3.97.0 inclusive.
Scope: release notes and official security advisories only. Sources are Payload's GitHub release
pages and GitHub Security Advisories on `payloadcms/payload`. Nothing here is an audit of this
repo. Data was retrieved through the GitHub API on 2026-12-30.

Release URL pattern: `https://github.com/payloadcms/payload/releases/tag/v<version>`.
Advisory URL pattern: `https://github.com/payloadcms/payload/security/advisories/<GHSA>`.

## 1. Security

### 1.1 Releases Payload itself labels as security-critical or vital

| Version | Date | Release-note label | URL |
| --- | --- | --- | --- |
| 3.97.0 | 2026-12-16 | "This release contains a set of critical security fixes… upgrade as soon as possible." | https://github.com/payloadcms/payload/releases/tag/v3.97.0 |
| 3.94.2 | 2026-11-24 | "Contains vital security updates." | https://github.com/payloadcms/payload/releases/tag/v3.94.2 |
| 3.93.0 | 2026-11-04 | "Contains vital security updates." | https://github.com/payloadcms/payload/releases/tag/v3.93.0 |
| 3.90.0 | 2026-09-18 | "This release contains a set of critical security fixes… Even if none of the listed items below affect you, we still recommend updating as soon as possible." | https://github.com/payloadcms/payload/releases/tag/v3.90.0 |

Per the 3.90.0 notes, exploit details and severity are deliberately omitted from the release notes,
and CVE/GHSA identifiers are published separately.

### 1.2 Published GitHub Security Advisories affecting this range

All were found at https://github.com/payloadcms/payload/security/advisories. Severity is as labelled by GitHub.
"Fixed in" is the earliest patched 3.x version listed in the advisory.

| GHSA | Severity | Title | Vulnerable (3.x) | Fixed in | Published |
| --- | --- | --- | --- | --- | --- |
| [GHSA-vh3h-m48v-h5vx](https://github.com/payloadcms/payload/security/advisories/GHSA-vh3h-m48v-h5vx) | **Critical** | MongoDB relationship sorting could expose protected data (`@payloadcms/db-mongodb`) | >= 3.30.0, < 3.94.2 | 3.94.2 | 2026-12-04 |
| [GHSA-j4q6-g29w-5cmg](https://github.com/payloadcms/payload/security/advisories/GHSA-j4q6-g29w-5cmg) | High | Queries on blocks fields could expose read-restricted field information | >= 3.0.0, < 3.93.0 | 3.93.0 | 2026-11-09 |
| [GHSA-9wh8-6gp5-gx53](https://github.com/payloadcms/payload/security/advisories/GHSA-9wh8-6gp5-gx53) | High | Stored XSS in `@payloadcms/richtext-lexical` | >= 3.0.0-beta.74, < 3.93.0 | 3.93.0 | 2026-11-09 |
| [GHSA-23qg-v79q-g836](https://github.com/payloadcms/payload/security/advisories/GHSA-23qg-v79q-g836) | High | Uploaded XSL files could bypass XML response protection in S3 storage | < 3.93.0 | 3.93.0 | 2026-11-09 |
| [GHSA-4h44-73qv-4mq5](https://github.com/payloadcms/payload/security/advisories/GHSA-4h44-73qv-4mq5) | High | Read-restricted field values could appear in document copies | >= 3.0.0, < 3.97.0 | 3.97.0 | 2026-12-17 |
| [GHSA-wc63-5fg7-7r49](https://github.com/payloadcms/payload/security/advisories/GHSA-wc63-5fg7-7r49) | Medium | SSRF via remote URL uploads | >= 3.18.0, < 3.93.0 | 3.93.0 | 2026-11-09 |
| [GHSA-fq8v-j6fp-3rrx](https://github.com/payloadcms/payload/security/advisories/GHSA-fq8v-j6fp-3rrx) | Medium | Uncontrolled resource consumption in Open Graph image endpoint (`@payloadcms/next`) | >= 3.0.0, < 3.93.0 | 3.93.0 | 2026-11-09 |
| [GHSA-wvw7-x9pg-w4cc](https://github.com/payloadcms/payload/security/advisories/GHSA-wvw7-x9pg-w4cc) | Medium | Insufficient session expiration after password changes | >= 3.44.0, < 3.90.0 | 3.90.0 | 2026-10-08 |
| [GHSA-8j2x-hjh9-3ff8](https://github.com/payloadcms/payload/security/advisories/GHSA-8j2x-hjh9-3ff8) | Medium | Incorrect authorization for framework collections | >= 3.0.0, < 3.94.2 | 3.94.2 | 2026-10-08 |
| [GHSA-8899-x9g3-4xgr](https://github.com/payloadcms/payload/security/advisories/GHSA-8899-x9g3-4xgr) | Medium | MongoDB operator-key handling can bypass field-level write access (`payload`, `@payloadcms/db-mongodb`) | >= 3.86.0, < 3.94.2 | 3.94.2 | 2026-11-24 |
| [GHSA-5hq9-fw98-756c](https://github.com/payloadcms/payload/security/advisories/GHSA-5hq9-fw98-756c) | Medium | Nested relationship filters could expose restricted information | >= 3.90.0, < 3.94.2 | 3.94.2 | 2026-12-04 |
| [GHSA-f58h-wwfg-3587](https://github.com/payloadcms/payload/security/advisories/GHSA-f58h-wwfg-3587) | Medium | Missing authorization in scheduled publishing (`@payloadcms/ui`) | >= 3.12.0, < 3.94.2 | 3.94.2 | 2026-12-04 |
| [GHSA-hq7c-j8vg-jgcj](https://github.com/payloadcms/payload/security/advisories/GHSA-hq7c-j8vg-jgcj) | Medium | Individual scheduled jobs could miss runs after unauthorized scheduling changes | >= 3.49.0, < 3.97.0 | 3.97.0 | 2026-12-17 |
| [GHSA-7qh2-rpvf-wqhh](https://github.com/payloadcms/payload/security/advisories/GHSA-7qh2-rpvf-wqhh) | Medium | Session information could be inferred through collection filters | >= 3.44.0, < 3.97.0 | 3.97.0 | 2026-12-17 |
| [GHSA-38h5-qqhf-p7cx](https://github.com/payloadcms/payload/security/advisories/GHSA-38h5-qqhf-p7cx) | Low | Read-restricted parent titles could appear in Nested Docs breadcrumbs (`@payloadcms/plugin-nested-docs`) | >= 3.0.0, < 3.97.0 | 3.97.0 | 2026-12-17 |

Notes:
- The only advisory rated **Critical** in this range is GHSA-vh3h-m48v-h5vx. Its text says it affects
  applications using the MongoDB adapter with `allowAdditionalKeys` enabled. It says other database adapters are not affected.
  Workaround listed: disable `allowAdditionalKeys` (same advisory URL).
- Advisory-to-release mapping comes from each advisory's "patched versions" field. Release notes
  do not name the GHSA ids.

### 1.3 Dependency-driven security fixes in release notes

These are listed in release notes as security-motivated dependency bumps. Some are marked breaking
(see section 2).

- 3.83.0: `drizzle-orm` bumped to 0.45.2 to resolve an SQL injection vulnerability, and `pg` to 8.20.0 (#16168). https://github.com/payloadcms/payload/releases/tag/v3.83.0
- 3.85.0: `mongoose` 8.22.1 for GHSA-wpg9-53fq-2r8h (#16688). https://github.com/payloadcms/payload/releases/tag/v3.85.0
- 3.85.2: high-severity audit vulnerabilities resolved (#17086); `js-cookie` override to ^3.0.7 for CVE-2026-46625 (#17000). https://github.com/payloadcms/payload/releases/tag/v3.85.2
- 3.87.1: `mongoose` 8.24.1 for GHSA-664h-wqgq-64gw (#17608); `@modelcontextprotocol/sdk` 1.30.0 for GHSA-frvp-7c67-39w9 (#17611). https://github.com/payloadcms/payload/releases/tag/v3.87.1
- 3.91.0: `email-nodemailer` upgraded to nodemailer 10 "to resolve security advisories" (#18736). https://github.com/payloadcms/payload/releases/tag/v3.91.0
- 3.94.1: vulnerable `deepmerge` dependency removed (#19266). https://github.com/payloadcms/payload/releases/tag/v3.94.1
- 3.95.0: `bson-objectid` replaced with an internal hex-id helper to resolve a security vulnerability (#20161). https://github.com/payloadcms/payload/releases/tag/v3.95.0
- 3.97.0: `db-mongodb` upgraded to mongoose 9 "for the mongodb driver security fixes" (#20446), then bumped to 9.13.6 (#20554). https://github.com/payloadcms/payload/releases/tag/v3.97.0

### 1.4 Security fix items in the "vital/critical" releases (from release-note bullets)

- 3.93.0: block child read access enforced in queries; blocks restricted to each field's configured types; `pasteURL` restrictions on remote URL uploads; XML response policy applied to XSL content; HTML converters in richtext-lexical escape stored values; OG endpoint `description` param clamped.
- 3.94.2: top-level update operators stripped before persistence; related-collection read constraints applied to nested relationship queries and draft find filters; formula-prefixed CSV values neutralized; default access scoped to the admin collection; MongoDB relationship-sort lookups excluded from results; server-function dispatch restricted to registered handlers; relationship labels in version diffs respect read access; publish permission checked in the schedule-publish server function.
- 3.97.0: read access respected for breadcrumbs; read-version access required when restoring versions; field read access checked on document duplication; cookies not forwarded to external upload URLs; SVG uploads inspected using their declared XML encoding; internal job statistics access restricted; first-user client configuration guarded; admin permissions required for first-party server functions; SDK path segments encoded; import-export ignores submitted IDs in synchronous exports.
- 3.90.0 detail is in section 2.2.

Source for each bullet list: the corresponding release page in section 1.1.

## 2. Explicit breaking changes, migration notes, behaviour changes

### 2.1 Items under a "BREAKING CHANGES" heading in release notes

| Version | Change | Source |
| --- | --- | --- |
| 3.89.0 | **Jobs access defaults improved** (#17867). A backport of v4 jobs-access changes (PR #17768). The release text gives no further detail. | https://github.com/payloadcms/payload/releases/tag/v3.89.0 |
| 3.91.0 | **Minimum Node.js raised to 20.18.1** (#18467). | https://github.com/payloadcms/payload/releases/tag/v3.91.0 |
| 3.91.0 | **`email-nodemailer` upgraded to nodemailer 10** (#18736). If you pass your own `transport` created with nodemailer 9, upgrade `nodemailer` to `^10` and remove `@types/nodemailer`. A transport typed by `@types/nodemailer` no longer type-checks. Runtime behaviour does not change. | same |
| 3.91.0 | **`@payloadcms/storage-azure` min Node 22.0.0** (from 20.18.1) because `@azure/storage-blob` bumped to 12.34.0 (#18469). | same |
| 3.92.0 | **Minimum Node.js raised to 22.23.4** (#18957); Node 24.22.1 and newer still supported. | https://github.com/payloadcms/payload/releases/tag/v3.92.0 |
| 3.94.0 | **Minimum Node.js raised to 22.23.5**, 24.22.3, 26.13.1 (#19556). | https://github.com/payloadcms/payload/releases/tag/v3.94.0 |
| 3.94.0 | **Next.js 16.x minimum raised to 16.4.5**; Next upgraded to 16.4.6 (#19673). | same |
| 3.94.0 | **React and Next peer requirements raised**: React/React DOM `~19.0.9 \|\| ~19.1.10 \|\| ~19.2.9 \|\| ^19.3.1`; Next.js `>=16.4.1 <17.0.0` for 16.x apps (#19461). | same |
| 3.97.0 | **`db-mongodb` upgraded to mongoose 9** (#20446). The "What?" body in the release notes is empty, so no migration detail is given. | https://github.com/payloadcms/payload/releases/tag/v3.97.0 |

### 2.2 3.90.0 upgrade notes (https://github.com/payloadcms/payload/releases/tag/v3.90.0)

This is the most significant upgrade step in the range. The release notes state:
- After upgrading, run `payload generate:types`.
- **Relational databases need a migration**: `payload migrate:create <name>` then `payload migrate`.

Each entry below is a heading in the 3.90.0 notes:

1. **Password changes revoke other sessions.** No action needed.
2. **Password reset clears lockouts; forgot-password is throttled.** Adds a new `resetPasswordRequestedAt` field to user collections. Regenerate types; relational DBs need a migration (e.g. `add-reset-password-requested-at`).
3. **Scheduled publishing preserves the scheduling user's auth collection.** Affected: queued publish/unpublish events at upgrade time, multiple admin-capable auth collections, direct `schedulePublish` queueing. Action: re-create pending scheduled events; pass `user: { relationTo, value }` in custom queue code; regenerate types. No DB migration.
4. **Stricter validation for SVG and XML uploads.** Affects SVG/XHTML/XML uploads, direct client uploads (Azure/custom), and code relying on path components in new filenames. Opt-out: `allowRestrictedFileTypes: true` in the collection's `upload` config.
5. **Client uploads hardened across all adapters** (`clientUploads: true`). For GCS, add `x-goog-if-generation-match` to the CORS allowed headers.
6. **Azure containers default to private** (`@payloadcms/storage-azure` with `allowContainerCreate: true`). To retain old behaviour: `containerAccess: 'blob'`.
7. **Client uploads stored in a per-upload folder**: new client uploads go to `<prefix>/<_objectKey>/<filename>` (including image sizes); `_objectKey` is a new upload-collection field; existing files are not moved; new uploads and replacements always live inside the collection prefix. Relational DBs get the `_objectKey` column through the migration.
8. **`disablePayloadAccessControl` no longer disables safe outbound fetch.** The notes also mention `disableAccessControl: true` in this context. Use a narrow `upload.skipSafeFetch` allowlist, or `skipSafeFetch: true` only if every accepted URL is trusted.
9. **External file fetches require a trusted origin.** Affects `upload.disableLocalStorage: true` with relative URLs that need a session cookie, `externalFileHeaderFilter` implementations (may now run more than once and receives an optional context with `isSameOrigin`), and non-HTTP(S) URLs. Action: configure `serverURL` or add the app origin to CORS/CSRF; use HTTP(S) URLs.
10. **Uploaded filename hardening.** A custom top-level `prefix` field on an upload collection used as ordinary data must be renamed or updated through trusted server code; storage-prefix changes must be submitted as part of a file replacement.
11. **Multipart uploads capped at 50MB by default.** Raise with `upload.requestSizeLimit` in the Payload config.
12. **Form Builder form-submission read access defaults to the admin collection.** Secondary auth collections lose read access to form submissions and `forms.emails` unless `formSubmissionOverrides.access` or `formOverrides.access` is set.
13. **Stricter `where` validation for polymorphic joins.** Complete `where` constraints are applied; unsupported filters throw `QueryError` (localized fields, fields inside arrays/blocks, paths through relationship/upload/JSON fields, `near`/`within`/`intersects`/`all` operators, incompatible field definitions across joined collections). It also affects folder browsing's read access and `baseFilter`/`baseListFilter`.
14. **API keys no longer readable after initial generation** (UI or Payload operations). To retain old behaviour: `auth: { useAPIKey: { reveal: true } }`.
15. **Lexical version bump** (PR https://github.com/payloadcms/payload/pull/18148). No change needed when using built-in rich text; custom features may need review. Do not install `lexical` or `@lexical/*` directly; use `@payloadcms/richtext-lexical/lexical` re-exports.

### 2.3 Behaviour changes stated in other release notes

| Version | Change | Source |
| --- | --- | --- |
| 3.83.0 | Plugin API expanded (#16247); Drizzle `uuidv7` support; slug field buttons hidden when read-only; `useCompositePrefixes` option for storage adapters (#16230). | https://github.com/payloadcms/payload/releases/tag/v3.83.0 |
| 3.87.0 | `image-size` replaced by `image-dimensions` for upload dimensions (#17571); arrays/blocks handle null values (#17278); Mongo errors on null values in arrays and blocks (#17190). Not flagged as breaking. | https://github.com/payloadcms/payload/releases/tag/v3.87.0 |
| 3.93.0 | Blocks restricted to each field's configured types, and block child read access enforced in queries (security fixes). Shared localized draft changes preserved (#17394). New option `auth.passwordHashIterations` (#19074). | https://github.com/payloadcms/payload/releases/tag/v3.93.0 |
| 3.94.0 | New `defaultAdminPanelUserAccess` access helper (#19675). | https://github.com/payloadcms/payload/releases/tag/v3.94.0 |
| 3.94.2 | Default access scoped to the admin collection; server function dispatch restricted to registered handlers; Drizzle deletes nested block rows when removing parent blocks (#19774). | https://github.com/payloadcms/payload/releases/tag/v3.94.2 |
| 3.95.0 | New `afterInit` and `afterHotReload` root hooks (#20152); Drizzle supports `all` query operator on Postgres/SQLite (#20233). | https://github.com/payloadcms/payload/releases/tag/v3.95.0 |
| 3.96.0 | `create-payload-app` upgrade behaviour updated (#19865). | https://github.com/payloadcms/payload/releases/tag/v3.96.0 |
| 3.97.0 | Block rows with a changed `blockType` are treated as new rows; Drizzle applies both `and` and `or` groups in the same where object; the Drizzle v2→v3 relationships migration binds stored parent IDs; import-export ignores submitted IDs in synchronous exports; cookies not forwarded to external upload URLs. | https://github.com/payloadcms/payload/releases/tag/v3.97.0 |

## 3. Project-specific implications

The project is pinned to Payload 3.83.0, uses the D1/SQLite adapter and R2 storage, and configures Lexical rich text. Its `package.json` currently pins Next.js 16.2.4 and React/React DOM 19.2.1, and declares Node.js support as `^18.20.2 || >=20.9.0`. See [`package.json`](../../package.json) and [`src/payload.config.ts`](../../src/payload.config.ts).

### Upgrade blockers / required coordination

- **Not a drop-in dependency bump:** Payload 3.97's Next.js peer range requires Next 16.4.5 or later in the 16.x line, and its React peer range requires React/React DOM 19.2.9 or one of the specified patched 19.0/19.1/19.3 lines. The current Next 16.2.4 and React 19.2.1 are below those floors. The 3.97 release also requires Node.js `^22.23.5 || ^24.22.3 || >=26.13.1`, which is stricter than the project's declared engines. Upgrade the build/install Node version and align Next/React before or with Payload. Source: [Payload 3.94.0 release notes](https://github.com/payloadcms/payload/releases/tag/v3.94.0), [Payload 3.97.0 package metadata](https://registry.npmjs.org/payload/3.97.0), and [@payloadcms/next 3.97.0 package metadata](https://registry.npmjs.org/@payloadcms/next/3.97.0).
- **D1 migration needed:** the 3.90.0 release instructs relational-database users to generate and run a migration, including an auth field addition. This project uses D1/SQLite and has both `Admins` and `Users` auth collections. Its `schema:update` command already includes type generation and migration creation/application; run it and review the generated migration as part of the upgrade. Source: [3.90.0 release notes](https://github.com/payloadcms/payload/releases/tag/v3.90.0), [`package.json`](../../package.json), [`src/payload.config.ts`](../../src/payload.config.ts).
- **MongoDB-only changes do not apply:** the GHSA-rated Critical relationship-sorting issue explicitly affects the MongoDB adapter with `allowAdditionalKeys` and says other adapters are unaffected. This project uses `@payloadcms/db-d1-sqlite`; the mongoose 9 breaking change in 3.97.0 is likewise irrelevant. Source: [GHSA-vh3h-m48v-h5vx](https://github.com/payloadcms/payload/security/advisories/GHSA-vh3h-m48v-h5vx), [3.97.0 release notes](https://github.com/payloadcms/payload/releases/tag/v3.97.0), [`src/payload.config.ts`](../../src/payload.config.ts).
- **Potentially relevant general security fixes:** 3.97.0 fixes a High-severity document-copy disclosure when a user can duplicate a document but cannot read all source fields; applicability depends on document-dependent field read access and duplicate permissions. The 3.93.0 Lexical stored-XSS advisory applies when Lexical content is versioned and users review version comparisons. The project has Lexical configured globally, and `Pages` has versions enabled with a rich-text block, so its configuration matches the advisory's versioning prerequisites; review version comparisons until upgraded. Sources: [GHSA-4h44-73qv-4mq5](https://github.com/payloadcms/payload/security/advisories/GHSA-4h44-73qv-4mq5), [GHSA-9wh8-6gp5-gx53](https://github.com/payloadcms/payload/security/advisories/GHSA-9wh8-6gp5-gx53), [`src/payload.config.ts`](../../src/payload.config.ts), [`src/admin/collections/Pages.ts`](../../src/admin/collections/Pages.ts), [`src/admin/blocks/TwoColumnTextLeft.ts`](../../src/admin/blocks/TwoColumnTextLeft.ts).
- **3.90.0 behavior checks:** the project has two auth collections and a Payload jobs configuration. The release changes scheduled-publishing user identity, but the source search found no custom `schedulePublish` queueing; verify there are no pending scheduled publish/unpublish jobs at upgrade time. The project uses R2, but its Media config does not enable `clientUploads`, so the 3.90 per-upload-folder/client-upload changes do not appear to apply as currently configured. Sources: [3.90.0 release notes](https://github.com/payloadcms/payload/releases/tag/v3.90.0), [`src/admin/jobs/index.ts`](../../src/admin/jobs/index.ts), [`src/admin/collections/Media.ts`](../../src/admin/collections/Media.ts).

**Bottom line:** upgrade within 3.x, but first align the Node/Next/React versions, then run and inspect the D1 migration and test auth, jobs, rich-text/version comparisons, and restricted-field duplication behavior. The MongoDB-specific Critical advisory is not an exposure for this project's configured database adapter; that does not make the broader security update optional.

## 4. Releases without a "BREAKING CHANGES" heading

3.83.0, 3.84.0, 3.84.1, 3.85.0, 3.85.1, 3.85.2, 3.86.0, 3.87.0, 3.87.1, 3.88.0, 3.90.0 (its upgrade notes are in a separate preamble, section 2.2), 3.90.1, 3.90.2, 3.92.1, 3.93.0, 3.94.1, 3.94.2, 3.95.0, 3.96.0.

## 5. Gaps

- 3.97.0's mongoose 9 breaking-change body is empty in the release notes. Check PR #20446 (https://github.com/payloadcms/payload/pull/20446) before relying on it.
- The 3.89.0 jobs-access change gives no detail beyond a link to v4 PR #17768 (https://github.com/payloadcms/payload/pull/17768).
- Release notes do not map GHSA ids to versions; the mapping above uses the advisories' patched-version fields.
- Per-advisory text was read in full only for GHSA-vh3h-m48v-h5vx. The other rows use the advisory metadata (title, severity, ranges). Read each advisory page for impact details.
- Payload's docs site (https://payloadcms.com/docs) was not separately fetched. The release bodies and advisories above are the authoritative sources used.
