# Depot Dispatch data boundary

`createRepository(transport, web)` and
`createProvisioning(transport, web, repository)` implement the shared core contracts.
The transport must bind API-relative requests to **the hosting web**, authenticate with
the current SharePoint session, support cancellation, and expose response headers.
No seed imports exist in the production repository; errors never return fixture data.
Writes use JSON-light (`application/json;odata=nometadata`) payloads without verbose
`__metadata` annotations, including list-shell creation. Read compatibility with verbose
ETag responses is separate and does not change the write format.
Repository/provisioning responses request `odata=minimalmetadata` so SharePoint includes
authoritative item ETags. `odata=nometadata` responses omit them; never fabricate a version
or use an unconditional write to compensate.

## Canonical exports

- `schema.ts`: `SCHEMA: readonly ListDefinition[]`, `schemaFor(ListKey)`, `COUNTS`,
  `APP_ID`, `OWNERSHIP_MARKER`, `SCHEMA_VERSION`, `SEED_VERSION`.
- Each list has `key`, `title`, web-relative `url`, `fields`, `ownItems`, `seedCount`.
  Each field has `name`, `type`, `required`, `description` and applicable `indexed`,
  `unique`, `maxLength`, `decimals`, `dateOnly`, `choices`, `lookup`.
- `seeds.ts`: `createSeeds(timeZone: string): readonly SeedRecord[]` and
  `SAMPLE_DISCLOSURE`. A seed is `{list,key,title,values}`. Values are primitives/null
  or `SeedReference {list,key}`. Resolve references in two passes for isolated preview
  fixtures; provisioning resolves actual destination IDs in dependency order.
- There are 114 fictional business seeds; the 28 operational Setup rows are created
  separately from actual application/web IDs, list GUIDs and explicit consent.
  Settings/planning use the frozen 2 December 2026 edition, not the current day.

## Service-required correction

The final inventory is **27 lists, 191 custom fields, 29 domain lookups, 21 unique
constraints and 81 indexed columns**. The original plan's 69-index estimate omitted
12 lookup indexes. SharePoint requires an index on every lookup enforcing Restrict
deletion; all 29 lookups therefore have indexes. See Microsoft's
[FieldLookup.RelationshipDeleteBehavior documentation](https://learn.microsoft.com/en-us/previous-versions/office/sp-pnp-dotnet/ee541772(v=office.15)).
No cascading deletions are configured.

Live-service correction: **21 server-enforced unique constraints**, not 28. SharePoint
forbids unique columns on lists with author-only read security. The seven private lists
retain `ReadSecurity=2` and indexed RecordKeys. Their app mutations are serialized through
conditional ETag leases on their existing Setup manifest rows; normal item permissions
are required there too. No extra lists, columns or records are needed, and no private
key, note body or selected target is written to the shared coordination metadata.
Direct list edits must preserve keys; duplicate or invalid keys are reported, not silently
normalized. This is app-coordinated key integrity, not a server unique-column guarantee.

## Operational behavior

Inspection never writes. `start` is the explicit-consent entry and checks effective
web/list permissions. Bootstrap reconciles races using unique keys, then conditional
ETags and a run ID protect a 120-second lease with 30-second heartbeats. Server Date
headers adjust lease time; a two-second expiry grace covers header rounding.
Same-list field writes are serialized; item writes are bounded to one at a time,
so no batch-envelope success is assumed. Retries honor Retry-After.

Partial runs add only absent approved keys and preserve existing values/versions.
Ready never re-enters seeding, including after business-row deletion. Schema damage
requires reviewed repair. Own-item settings and explicit author filters cover seven
lists, but administrators/Manage Lists users can still access their contents.

Repository lookup values use the **field name** and numeric item ID. Only REST
serialization appends `Id`. Date-only writes use noon in the hosting web's configured
IANA time zone, with zoned read-back. Currency fields are explicitly USD/locale 1033.
Prepared-slip `SourceVersion` uses the shared `sourceVersion` contract: the order's
ETag plus Modified timestamp. Preparation, repository validation/read-back and the
current-copy check must all use this exact contract.
Multi-list reads compare LastItemUserModifiedDate before/after, retry at most three
whole generations, validate relationships and honor cancellation.

Focused protocol/fault tests are not tenant acceptance. Actual SharePoint schema
creation, date-only regional read-back, least-privileged accounts, bootstrap field
races and installed-package traffic still require an authorized authenticated web.
