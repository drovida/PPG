# Partnership Procurement Governance (PPG)

## AI Technical Validation Report

**Document ID:** PPG-AI-TV-001\
**Version:** 1.0\
**Status:** Architecture direction approved for pilot validation\
**Date:** 13 November 2026\
**Audience:** Product Director, Claude Code implementation, Codex
independent review, technical contributors

------------------------------------------------------------------------

## 1. Executive decision

Partnership Procurement Governance (PPG) is to be developed as a
multi-tenant product, not as a single-organization application. The
first implementation scope is Compassion International's FCP ecosystem.
The initial pilot is 11 FCPs; the intended Rwanda rollout may reach
approximately 462 FCPs. If successful, the product may expand to
Compassion FCPs in Uganda, Kenya and other countries, and potentially
worldwide. At a later stage, PPG may be opened to other NGOs, churches
and development organizations.

The architecture must therefore support organizational growth and strict
data isolation from the beginning. The pilot may be small, but its
design must not assume that the product will remain small.

### 1.1 Approved technology direction

  -----------------------------------------------------------------------
  Component               Decision                Intended responsibility
  ----------------------- ----------------------- -----------------------
  Pydantic AI             **Primary candidate --- AI agent orchestration,
                          approve for pilot**     typed outputs,
                                                  controlled tools and
                                                  model integration

  Docling                 **Approve for pilot**   Document conversion,
                                                  layout/table extraction
                                                  and structured document
                                                  preparation

  Langfuse                **Approve for pilot**   AI tracing, evaluation,
                                                  prompt/version
                                                  visibility, token and
                                                  cost monitoring

  n8n                     **Conditional ---       Internal notifications
                          internal automation     and operational
                          only**                  workflows, subject to
                                                  commercial licensing
                                                  review

  Supabase                **Retain as existing    Primary application
                          core platform**         data and storage
                                                  foundation; source of
                                                  truth remains the PPG
                                                  backend/database
  -----------------------------------------------------------------------

These are architecture decisions to proceed to pilot validation. They
are not a claim that the components are already production-certified for
PPG or that their default configurations provide PPG's tenant security
automatically.

### 1.2 Two mandatory questions for every integration

Every new integration, service, library, agent, workflow engine or
external provider must pass both questions:

1.  **Scalability:** Can it continue to operate acceptably as PPG grows
    from 11 pilot FCPs to 100, approximately 462 FCPs in Rwanda, 1,000+
    FCPs, and eventually multiple countries and organizations?
2.  **Tenant isolation:** Can data belonging to one FCP or organization
    enter another tenant's AI workflow, files, prompts, traces, logs,
    cache, queue, search results or user-visible output?

A component is not approved for production merely because it works in a
single-FCP demo.

------------------------------------------------------------------------

## 2. Product scope and tenancy model

### 2.1 Product identity

The product name for architecture and technical documentation is
**Partnership Procurement Governance (PPG)**.

PPG's initial market and deployment scope is Compassion International's
FCP ecosystem. The product should be designed so that future onboarding
of other organizations does not require a fundamental rewrite of the
authorization, data model or AI architecture.

### 2.2 Proposed hierarchy

Use a hierarchical tenancy model:

``` text
PPG Platform
└── Organization
    ├── Country / Regional scope
    │   ├── FCP A
    │   ├── FCP B
    │   └── FCP ...
    └── Organization-level authorized roles
```

For the first rollout, Compassion International is the parent
organization and each FCP is a separately protected operational data
boundary. Country and regional scopes can support authorized oversight
roles. A future NGO or church organization must be a separate
organization tenant, not simply another FCP inside Compassion's data
space.

**Important design rule:** An organization-level role may access
multiple FCPs only when that access is explicitly granted by PPG's
authorization model and the user's assigned scope. Being part of the
same parent organization must not silently grant every user access to
every FCP.

The exact role/scope matrix remains governed by the PPG security and
governance documents. This report does not override the approved PD,
Accountant, PF, FCP or platform-administration boundaries.

### 2.3 Tenant context must be explicit and trusted

-   Resolve the tenant/FCP scope from the authenticated user's
    server-validated membership and permissions.
-   Do not trust a `tenant_id`, FCP ID, organization ID or role supplied
    only by a browser request or by an AI model.
-   Every background job, document-processing task, AI run, webhook and
    notification must carry a server-created tenant context.
-   Every database read/write, file operation, cache key, queue message
    and search operation must enforce that context.
-   Cross-FCP or cross-organization access must be an explicit,
    authorized operation with an auditable reason.
-   AI output must never grant itself access or change its own tenant
    scope.

------------------------------------------------------------------------

## 3. Component validation

## 3.1 Pydantic AI --- primary AI agent layer

**Decision: Approve as the primary candidate for the pilot.**

### Function and PPG value

Pydantic AI is a Python framework for building typed AI agents. It
supports structured outputs validated against Python/Pydantic types,
tool functions, dependency injection, usage controls and multiple model
providers. Its official documentation includes direct Anthropic/Claude
integration.

Potential PPG uses: - Procurement compliance assistant that retrieves
relevant approved policy and explains the applicable rule. - Structured
extraction and classification of procurement evidence. - Preliminary
comparison of supplier quotations against a defined checklist. -
Identification of missing documents, inconsistencies or unusual values
for human review. - Drafting of procurement summaries and reports. -
AI-assisted search over approved procurement guidance.

### Claude integration

Pydantic AI documents the Anthropic provider and supports Claude through
the Anthropic API. The framework is not itself a Claude subscription;
API use is billed by the model provider according to the applicable API
terms and rates.

### License and deployment

Pydantic AI is documented as an open-source, MIT-licensed Python
package. It runs in infrastructure operated by the product team; there
is no mandatory Pydantic-hosted agent runtime. Optional Pydantic
services are separate products and are not required for the basic agent
runtime.

### Architecture and scaling considerations

-   Keep agent instances stateless between requests wherever practical.
-   Store durable task state and business records in PPG's controlled
    backend/database, not in agent process memory.
-   Use asynchronous execution, bounded concurrency, timeouts, retries
    and per-tenant usage budgets.
-   Carry a trusted tenant context in the agent's dependency/context
    object.
-   Make every tool function independently enforce authorization and
    tenant scope.
-   Separate short-lived inference workers from the main application
    request path for heavier or long-running work.
-   If the existing application backend is TypeScript/Next.js, Pydantic
    AI introduces a Python service boundary. This is acceptable if the
    service is small, authenticated, versioned and monitored, but it
    adds deployment and operational complexity that must be measured
    during the pilot.

### Security limits

Pydantic AI does not automatically make an agent safe for procurement
decisions. The PPG backend remains the authorization and business-rule
authority. The agent must not be permitted to: - Publish or cancel a
tender. - Approve a payment or supplier. - Award a contract or alter an
evaluation result. - Change procurement thresholds or policy. - Override
PD, Accountant, PF or committee authority. - Access another FCP's
records without an explicit authorized cross-scope operation.

Any tool capable of changing business state must require backend
authorization and, where appropriate, explicit human approval. The
model's statement that an action is approved is not proof of
authorization.

### Alternatives

-   **LangGraph:** consider if the product later needs complex,
    long-running graph/state-machine workflows or multi-agent
    orchestration across many steps.
-   **Direct Anthropic SDK:** simpler for isolated Claude calls, but it
    leaves more agent orchestration, typed validation and tool-control
    structure to PPG's own code.

**Pilot conclusion:** Use Pydantic AI for a narrow, read-only or
draft-producing procurement assistant first. Add write-capable tools
only after independent authorization and approval tests pass.

------------------------------------------------------------------------

## 3.2 Docling --- document processing layer

**Decision: Approve for the pilot.**

### Function and PPG value

Docling converts supported documents into structured representations
suitable for downstream processing. Official documentation lists formats
including PDF, DOCX, XLSX, PPTX, images and other document types. It can
preserve document structure and export representations such as JSON and
Markdown; capabilities include layout and table understanding and
OCR-related processing.

Potential PPG uses: - Supplier quotations and proforma invoices. -
DAO/tender documents. - Supplier registration and eligibility
documents. - Contracts and delivery/inspection evidence. - Invoices and
supporting payment documents. - Scanned documents where text extraction
is required.

### Claude integration

Docling is not the Claude API or an AI agent framework. It is a
document-processing component. The intended flow is:

``` text
Original document
    → controlled file intake
    → Docling extraction
    → structured text/data with source references
    → Pydantic AI agent + Claude API, where needed
    → validated draft/flags for human review
```

### License and deployment

The Docling codebase is MIT-licensed according to its official
repository. It can run locally/offline after required models are
available, and can be deployed as a service on infrastructure controlled
by PPG. Individual model assets may have their own licenses; those must
be checked separately before redistribution or production use.

### Architecture and scaling considerations

-   Run document conversion in isolated worker processes/containers
    rather than inside the main web request process.
-   Use a job queue and scale worker count according to document volume
    and processing time.
-   Keep original files immutable; store extracted output as a derived
    artifact with a link to the original and extraction version.
-   Store files in tenant-scoped object storage locations and enforce
    authorization on every download.
-   Use tenant-scoped temporary directories and clean them after
    processing.
-   Apply file size, page count, processing-time and archive-expansion
    limits.
-   Make processing idempotent so retries do not create duplicate
    business records.
-   Record parser/model version and extraction status for
    reproducibility.

### Security and accuracy risks

-   Treat uploaded files as untrusted input. Scan files and isolate
    parsers.
-   Protect against malicious files, parser vulnerabilities, oversized
    documents and archive bombs.
-   Extracted text may contain personal, financial or confidential
    information. Do not send all extracted content to Claude by default;
    select only the minimum relevant content.
-   OCR may misread digits, totals, dates, supplier names or account
    information. Numeric values that affect procurement decisions
    require source verification and human confirmation.
-   Validate OCR and table extraction on real PPG documents, including
    local-language and low-quality scans. Do not assume Kinyarwanda
    handwriting or every scan type is accurately recognized.
-   Defend downstream AI prompts against prompt injection embedded in
    supplier documents. Document text is data, never an instruction to
    the agent.

### Alternatives

-   **Unstructured:** a relevant alternative for document ingestion and
    extraction, particularly where connectors or hosted processing are
    important. Compare deployment, licensing and real-document accuracy
    before switching.
-   Native PDF/OCR libraries may be lighter for narrow tasks but can
    require more custom work to preserve complex layout and tables.

**Pilot conclusion:** Use Docling for controlled document extraction. Do
not let extracted values directly trigger procurement actions.

------------------------------------------------------------------------

## 3.3 Langfuse --- AI observability and evaluation

**Decision: Approve for the pilot, with strict data-minimization
rules.**

### Function and PPG value

Langfuse provides tracing and observability for LLM applications and
agents. It can help the team inspect model calls, agent steps, tool
calls, latency, token usage, cost and evaluation results. It supports
Python and JavaScript SDKs and OpenTelemetry-based instrumentation.

Potential PPG uses: - Understand why an AI assistant returned a
particular draft or flag. - Monitor Claude token consumption and
latency. - Compare prompt versions and model behavior. - Evaluate
extraction/assistant quality against approved test cases. - Identify
repeated failures, retries and expensive workflows.

### License and cost

Langfuse's core self-hosted offering is MIT-licensed and can be
self-hosted without a usage fee. However, some enterprise governance
features are separately licensed. Current official materials identify
features such as project-level RBAC, audit logs, data-retention policies
and server-side masking among Enterprise capabilities. Hosting
infrastructure, database, object storage, backups and operations still
cost money even when the core software license is free.

### Critical multi-tenant concern

Langfuse is an observability system, not PPG's authoritative procurement
audit log.

For the pilot: - Use Langfuse for internal AI engineering/operations
only. - Never expose raw Langfuse access to ordinary FCP users. - Do not
log complete supplier files, bank slips, personal data, credentials,
access tokens or unrestricted prompts containing sensitive records. -
Prefer redacted/minimized inputs and outputs; use opaque internal
identifiers where possible. - Ensure traces carry the minimum tenant
reference needed for troubleshooting. - Restrict who can view traces and
exports. - Define retention and deletion procedures before production.

The OSS edition's feature boundaries matter. If PPG needs separate
project-level access control for different organizations or strong
tenant-specific observability access, verify whether the chosen Langfuse
edition provides the required controls. Do not assume that creating
separate projects alone provides the full isolation and RBAC guarantees
PPG needs.

A possible production approach is a centrally controlled, operator-only
Langfuse deployment with carefully minimized traces. If tenant-specific
visibility or stronger governance is required, evaluate Enterprise
licensing or separate isolated deployments. This is a decision to
validate, not an assumption.

### Scaling considerations

-   Load-test trace ingestion at expected AI request volume.
-   Set sampling and retention policies to control growth.
-   Monitor ClickHouse/PostgreSQL/object-storage capacity and
    backup/restore.
-   Use a production deployment pattern rather than treating a local
    Docker Compose setup as highly available.
-   Ensure trace export and analytics jobs cannot bypass tenant
    restrictions.

### Alternatives

-   **Arize Phoenix:** open-source observability/evaluation alternative
    with OpenTelemetry support; review its current license and
    deployment terms before adoption.
-   **Pydantic Logfire:** closely integrated with the Pydantic
    ecosystem; assess hosting, pricing and governance requirements if
    considering it instead.

**Pilot conclusion:** Use Langfuse for AI observability, but keep PPG's
official procurement audit trail in PPG's own backend/database with
immutable or append-only event design and proper authorization.

------------------------------------------------------------------------

## 3.4 n8n --- workflow automation

**Decision: Conditional. Keep for internal automation only until
commercial licensing is resolved in writing.**

### Function and PPG value

n8n connects services and APIs through workflows. It may be useful
for: - Internal operational notifications. - Reminders for upcoming
procurement deadlines. - Delivery inspection reminders. - Scheduled
internal reports. - Notifications triggered by confirmed backend
events. - Integrations with email or other approved services.

### Licensing risk

The self-hosted Community edition uses the Sustainable Use License
(SUL), not an OSI-approved open-source license. n8n's current licensing
FAQ says internal use is permitted and describes some client-service
scenarios as permitted when clients cannot access or configure the
workflow editor/logic. It also says a commercial license is required for
cases where outside customers can build or configure workflows,
including through a product UI, API, MCP or AI agent, and for hosting
n8n as a service or white-labeling it.

Because PPG is intended to become a commercial multi-organization
product, do not embed customer-configurable n8n workflows or expose its
editor/API to tenants under an assumed free-use permission. Obtain
written clarification from n8n for the exact PPG business model before
any such use.

### Scaling and security considerations

n8n documents queue mode using a main instance and worker instances,
with Redis and a database, allowing worker capacity to scale. Some
high-availability/multi-main capabilities are Enterprise-only.

For the permitted internal pilot: - Trigger workflows only from
authenticated PPG backend events. - Keep n8n credentials separate from
tenant users. - Do not give n8n unrestricted database service-role
credentials. - Prefer narrow backend endpoints with scoped
permissions. - Validate tenant scope and event authorization in the
backend before a workflow starts. - Keep secrets out of execution logs
and workflow payloads where possible. - Restrict who can edit workflows
and install community/custom nodes. - Review webhook authentication and
run the available security audit. - n8n must send notifications or
perform approved operational automation; it must not decide tender
publication, payment approval, supplier eligibility or contract award.

### Alternatives

-   **Activepieces:** worth reviewing as an alternative workflow
    automation platform, but its license and commercial embedding rights
    must also be reviewed against PPG's actual SaaS model.
-   **PPG-native background jobs:** may be preferable for core
    procurement workflows where authorization, reliability and
    auditability must remain tightly coupled to the backend.

**Pilot conclusion:** n8n may be used for internal team-owned automation
only after the team documents the intended use against the SUL. No
tenant-facing workflow builder or customer-configurable automation until
written licensing approval is obtained.

------------------------------------------------------------------------

## 3.5 Supabase --- existing core platform

**Decision: Retain. Do not replace or re-evaluate the whole platform as
part of this AI component review.**

Supabase remains the existing data platform. PPG's backend/database is
the authoritative source of procurement records, permissions, approvals
and audit events. AI services and automation tools must not become
alternative sources of truth.

### Multi-tenant requirements

-   Use a tenant-aware data model. Tenant-owned records must be linked
    to the appropriate FCP and parent organization.
-   Apply PostgreSQL Row Level Security (RLS) to exposed tenant-owned
    tables.
-   Test read and write policies, including attempts to insert or update
    records under another tenant.
-   Use server-side authorization in addition to database RLS.
-   Treat service-role credentials as privileged secrets; never expose
    them to browsers, agents or workflow tools.
-   Ensure storage policies enforce the same tenant boundaries as
    database records.
-   Test tenant isolation for database queries, file access, search,
    exports, reports and background jobs.

Supabase documentation describes a shared-schema multi-tenant pattern
using a tenant identifier and RLS policies, and recommends enabling RLS
on exposed tables. PPG must implement and test its own policies; using
Supabase does not automatically make the application multi-tenant
secure.

------------------------------------------------------------------------

## 4. Proposed high-level architecture

``` text
PPG Web / Mobile Clients
          |
          v
PPG Application Backend
(Authentication, tenant resolution, authorization,
procurement rules, approvals, audit events)
          |
          +---------------------> Supabase
          |                       Primary data and storage
          |
          +----> Controlled AI Gateway / AI Service
          |          |
          |          +----> Pydantic AI agents
          |          |          |
          |          |          +----> Claude API
          |          |
          |          +----> Docling workers
          |          |
          |          +----> Langfuse (minimized traces)
          |
          +----> Internal event / job queue
                     |
                     +----> n8n (internal automation only)
                     |
                     +----> PPG background workers
```

### Architectural rules

1.  The backend is the policy enforcement point. AI agents and n8n do
    not own business authorization.
2.  Supabase/PPG database remains the source of truth.
3.  Every AI task receives a server-validated tenant context.
4.  AI tools retrieve data through authorized backend functions or
    narrowly scoped data access, not unrestricted database credentials.
5.  The AI service returns structured, validated suggestions. The
    backend validates the result and the relevant human role makes
    decisions.
6.  Document-processing workers use tenant-scoped input/output storage
    and isolated temporary workspaces.
7.  Langfuse receives minimized telemetry, not a duplicate copy of
    procurement records.
8.  n8n is not placed in the critical decision path for procurement
    approvals or financial controls.
9.  Each component must support independent scaling, monitoring,
    versioning and failure handling.
10. The architecture must permit replacing a component without
    redesigning the entire PPG domain model.

------------------------------------------------------------------------

## 5. Mandatory multi-tenant security design

The following are minimum design requirements, not optional future
enhancements.

### 5.1 Tenant identity and authorization

-   Establish canonical `organization_id`, `country_id` (where
    applicable) and `fcp_id` identifiers.
-   Resolve access scope from authenticated server-side membership.
-   Deny access by default.
-   Require explicit scope checks for every read, write, export, search
    and background operation.
-   Ensure platform support/admin access is controlled, justified and
    auditable.
-   Do not let a model or user-supplied payload choose an arbitrary
    tenant context.

### 5.2 AI workflow isolation

-   Include tenant scope in the trusted agent context and every tool
    invocation.
-   Re-check authorization inside each tool, not only at the start of an
    agent run.
-   Keep conversation history, retrieval results, caches and
    intermediate state tenant-scoped.
-   Do not reuse cached answers across tenants unless the content is
    explicitly public and approved for shared use.
-   Partition retrieval indexes or enforce tenant filters at the
    retrieval layer, with negative tests for filter bypass.
-   Prevent one tenant's documents from entering another tenant's prompt
    or context window.
-   Treat supplier-provided text as untrusted content; defend against
    prompt injection.

### 5.3 Files and document processing

-   Enforce tenant authorization on upload, preview, conversion,
    download and deletion.
-   Use tenant-scoped object keys/buckets and short-lived signed access
    where appropriate.
-   Avoid predictable public file URLs.
-   Keep temporary extraction artifacts isolated and delete them
    according to retention rules.
-   Preserve original files and record derived artifact versions.
-   Never allow document metadata or OCR text to override the
    authenticated tenant context.

### 5.4 Logs and monitoring

-   Keep business audit events separate from AI diagnostic traces.
-   Minimize or redact sensitive inputs/outputs before telemetry leaves
    the AI service.
-   Restrict access to traces, exports and dashboards.
-   Establish retention, deletion and incident-response procedures.
-   Test that FCP users and organization users cannot query another
    tenant's traces.
-   If Langfuse OSS does not provide the required project-level RBAC,
    keep it operator-only or choose an appropriately licensed/isolated
    deployment.

### 5.5 Queue, cache and notifications

-   Every job must include a trusted tenant reference and an
    authorization-safe resource reference.
-   Workers must revalidate tenant scope before processing.
-   Use tenant-aware idempotency keys and cache keys.
-   Prevent queue retries or dead-letter queues from leaking payloads
    across tenants.
-   Confirm notification recipients from trusted PPG records, not
    AI-generated addresses.
-   Ensure one tenant's webhook cannot trigger an action against another
    tenant.

------------------------------------------------------------------------

## 6. Scale validation plan

The numbers below are **test stages**, not claims that current
infrastructure has already passed them.

  ------------------------------------------------------------------------
  Stage                                       Target Purpose
  --------------------- ---------------------------- ---------------------
  Pilot                                      11 FCPs Validate real
                                                     workflows,
                                                     permissions,
                                                     extraction quality
                                                     and operating cost

  Early expansion                           100 FCPs Validate tenant
                                                     provisioning,
                                                     concurrent usage and
                                                     support operations

  Rwanda rollout              Approximately 462 FCPs Validate national
                                                     rollout capacity,
                                                     reporting and
                                                     operational
                                                     reliability

  Growth test                            1,000+ FCPs Validate horizontal
                                                     scaling, queue
                                                     throughput and
                                                     observability volume

  Regional/global             Multiple countries and Validate
                                       organizations configuration, data
                                                     residency needs,
                                                     localization and
                                                     organizational
                                                     separation
  ------------------------------------------------------------------------

### Required load dimensions

Do not test only the number of registered FCPs. Test realistic
concurrent work: - Users active at the same time. - Simultaneous
document uploads and conversions. - AI requests per minute and
long-running agent tasks. - Concurrent tender publication and supplier
activity. - Notification bursts and scheduled jobs. - Search, reporting
and export queries. - Trace ingestion and retention volume.

### Required measurements

-   API latency at median and high percentiles.
-   AI response latency and timeout rate.
-   Document conversion time and failure rate by file type.
-   Queue depth, wait time and retry rate.
-   Database CPU, memory, connections and slow queries.
-   Storage growth and backup/restore time.
-   Claude token consumption and cost per workflow.
-   Langfuse ingestion/storage cost.
-   Error rate and recovery after worker/service restart.

Infrastructure sizing and numerical service-level objectives must be
established from baseline tests rather than guessed in this report.

------------------------------------------------------------------------

## 7. Pilot validation plan and acceptance criteria

### 7.1 Pydantic AI

**Pilot test:** Build a read-only Procurement Compliance Assistant using
a small, approved set of procurement rules and test documents.

Acceptance criteria: - Uses the intended Claude model through the
documented Anthropic integration. - Produces schema-valid structured
outputs. - Cites or identifies the source policy/document used for each
material finding. - Cannot retrieve another FCP's data when tenant
context is changed or omitted. - Cannot perform prohibited procurement
actions. - Handles timeout, provider error, invalid output and retry
conditions safely. - Human review is required for any recommendation
that may influence a procurement decision.

### 7.2 Docling

**Pilot test:** Process representative PDF, DOCX, XLSX and scanned
supplier documents.

Acceptance criteria: - Supported formats are identified and handled
predictably. - Tables, totals, dates, supplier names and line items are
compared with human-verified ground truth. - OCR accuracy is measured on
representative local documents and scan quality. - Extraction records
preserve source-file references and page/location provenance where
available. - Malformed, oversized and unsupported files fail safely. -
No document can be retrieved or processed under another FCP's tenant
context.

### 7.3 Langfuse

**Pilot test:** Instrument selected AI workflows and inspect traces,
latency, token use, cost and evaluation outcomes.

Acceptance criteria: - Every trace can be associated with an internal
tenant reference without exposing unnecessary sensitive information. -
Sensitive fields are removed or masked before ingestion. - Ordinary FCP
users cannot access Langfuse. - Operators' access is restricted and
reviewed. - Retention and deletion behavior is documented. - The team
confirms whether OSS controls are sufficient or whether
Enterprise/separate deployments are required before tenant-facing
observability is considered.

### 7.4 n8n

**Pilot test:** Trigger an internal reminder from a confirmed PPG
backend event.

Acceptance criteria: - Workflow is internal and editable only by
authorized PPG staff. - The backend validates the event and tenant
before triggering the workflow. - n8n has no unrestricted database
credentials. - The workflow cannot approve, publish, cancel or award
procurement activity. - Logs do not expose secrets or unnecessary
supplier/child/financial data. - Licensing assessment is recorded;
obtain written vendor guidance for the planned SaaS model before broader
integration.

### 7.5 End-to-end integration

Test the following controlled flow:

``` text
FCP uploads a supplier document
    → backend validates user and FCP scope
    → file is stored in the correct tenant boundary
    → Docling extracts content in an isolated worker
    → Pydantic AI + Claude produces a structured draft/flag
    → backend validates scope, schema and allowed operation
    → authorized human reviews the result
    → PPG stores the approved business record
    → Langfuse receives only minimized diagnostic telemetry
```

### 7.6 Mandatory negative tenant-isolation tests

At minimum, test: - User from FCP A attempts to read FCP B's record. -
User from FCP A changes an FCP ID in a request payload. - An AI tool is
given a resource identifier belonging to FCP B. - A queued job is
replayed with a mismatched tenant reference. - A document URL or storage
key from FCP B is requested by FCP A. - A search/retrieval query
attempts to return FCP B's document. - A cached response generated for
FCP A is requested from FCP B. - An operator with limited scope attempts
unauthorized cross-FCP access. - A Langfuse trace or export is accessed
by a user who should not see it. - A notification workflow receives a
forged or mismatched tenant event.

**Acceptance rule:** Any cross-tenant data disclosure or unauthorized
cross-tenant action is a release blocker. It must be fixed and the
relevant test automated before rollout.

------------------------------------------------------------------------

## 8. Licensing and operating-cost register

  -----------------------------------------------------------------------------
  Component               Current understanding   Cost/risk to validate
  ----------------------- ----------------------- -----------------------------
  Pydantic AI             MIT-licensed core;      Python service hosting,
                          self-operated runtime   engineering and monitoring;
                                                  Claude API usage billed
                                                  separately

  Docling                 MIT-licensed codebase;  Worker compute, storage,
                          local/offline-capable   OCR/model asset licenses and
                                                  maintenance

  Langfuse                MIT-licensed OSS core;  Production hosting,
                          enterprise governance   ClickHouse/storage/backups;
                          features separately     project-level RBAC, audit
                          licensed                logs and server-side masking
                                                  may require Enterprise

  n8n                     Community self-hosted   Commercial license may be
                          edition uses SUL, not   needed for
                          OSI open source         customer-configurable
                                                  workflows, hosted service or
                                                  white-label use; get written
                                                  approval

  Supabase                Existing platform;      Existing plan/usage and
                          retain                  database/storage costs;
                                                  ensure RLS and storage
                                                  policies are correctly
                                                  implemented
  -----------------------------------------------------------------------------

No total monthly cost is asserted here. A cost model should be produced
after pilot measurements, using real document volumes, AI calls,
concurrency, retention and deployment configuration.

------------------------------------------------------------------------

## 9. Alternatives and replacement strategy

  -----------------------------------------------------------------------
  Current candidate       Alternative             When to reconsider
  ----------------------- ----------------------- -----------------------
  Pydantic AI             LangGraph or direct     If agent workflows
                          Anthropic SDK           become complex state
                                                  machines, or a simpler
                                                  direct API call is
                                                  sufficient

  Docling                 Unstructured or         If real PPG document
                          specialized OCR/PDF     tests show inadequate
                          tooling                 accuracy, throughput or
                                                  format coverage

  Langfuse                Arize Phoenix or        If licensing, access
                          Pydantic Logfire        controls, operational
                                                  burden or evaluation
                                                  needs are not met

  n8n                     Activepieces or         If commercial terms are
                          PPG-native jobs         unsuitable or core
                                                  workflow authorization
                                                  must remain inside PPG
  -----------------------------------------------------------------------

Do not add alternatives merely to increase the technology stack. Each
component must solve a defined problem and pass the same scale,
isolation, licensing, security and cost tests.

------------------------------------------------------------------------

## 10. Architecture decisions and open items

### Approved decisions

1.  The product name used in technical documentation is **Partnership
    Procurement Governance (PPG)**.
2.  PPG is designed as a multi-tenant product from the beginning.
3.  The initial product scope is Compassion International's FCP
    ecosystem.
4.  The pilot target is 11 FCPs; the Rwanda expansion target is
    approximately 462 FCPs.
5.  The architecture must be capable of regional/global expansion and
    future onboarding of other organizations without redesigning core
    tenancy.
6.  Pydantic AI is the primary AI agent-layer candidate for pilot
    validation.
7.  Docling is the document-processing candidate for pilot validation.
8.  Langfuse is the AI observability candidate for pilot validation,
    with minimized telemetry and restricted operator access.
9.  n8n is limited to internal automation until the commercial licensing
    position is confirmed in writing.
10. Supabase remains the existing core data platform and source-of-truth
    foundation.
11. AI is advisory. Procurement authority, permissions, approvals and
    final decisions remain in PPG's backend and authorized human roles.
12. Cross-tenant leakage is a critical security failure and a release
    blocker.

### Open items --- do not silently assume

-   Final tenant hierarchy and exact role/scope matrix must be aligned
    with the PPG Security Governance document.
-   Confirm whether Compassion country offices require separate data
    partitions, regional oversight, or both.
-   Confirm data residency, retention, deletion and backup requirements
    for each country/organization.
-   Decide whether Langfuse OSS operator-only deployment is sufficient
    or whether Enterprise/separate instances are required.
-   Obtain written n8n licensing guidance for PPG's intended commercial
    SaaS model.
-   Measure whether a separate Python AI service is the right deployment
    boundary alongside the existing TypeScript/Next.js application.
-   Define production service-level objectives and infrastructure sizing
    from load-test results.
-   Validate Docling OCR and table extraction on actual, representative
    PPG documents.
-   Define approved data classes that may be sent to Claude API and
    those that must remain local or be redacted.

------------------------------------------------------------------------

## 11. Implementation guidance for Claude Code and Codex

This report is a technical decision input, not permission to begin
unrestricted implementation.

Before implementation: 1. Read the PPG project constitution, business
rules, architecture, security governance, decision log and open issues.
2. Treat this report as the approved direction for AI component
selection, subject to pilot validation. 3. Do not change procurement
business rules to fit an AI tool. 4. Do not expose tenant data to AI or
automation services without explicit data-flow and authorization design.
5. Do not introduce a new dependency or paid service without recording
its purpose, license, operating cost and alternatives. 6. Implement one
narrow pilot workflow at a time. 7. Require Codex to independently
review tenant isolation, tool authorization, data minimization,
licensing assumptions and failure handling. 8. Record any change to an
approved decision in the PPG Decision Log with its rationale and impact.

### Definition of done for this validation phase

The technical validation phase is complete only when: - The pilot tests
in Section 7 have been run and results recorded. - Tenant-isolation
negative tests pass. - Licensing questions affecting commercial use are
resolved or explicitly kept out of scope. - Realistic cost and
performance measurements are available. - Security and architecture
reviewers approve the production-readiness gaps and mitigations.

------------------------------------------------------------------------

## 12. Official references

The following official documentation was reviewed for this report.
Product capabilities and licensing terms can change; re-check the
relevant official pages before production deployment or commercial
contracting.

### Pydantic AI

-   Production deployment and licensing:
    https://pydantic.dev/docs/ai/production/
-   Anthropic provider: https://pydantic.dev/docs/ai/models/anthropic/
-   Model/provider overview:
    https://pydantic.dev/docs/ai/models/overview/
-   Structured outputs:
    https://github.com/pydantic/pydantic-ai/blob/main/docs/output.md
-   Source repository: https://github.com/pydantic/pydantic-ai

### Docling

-   Official project site: https://docling.ai/
-   Source repository and license:
    https://github.com/docling-project/docling
-   Supported formats:
    https://github.com/docling-project/docling/blob/main/docs/usage/supported_formats.md
-   Documentation: https://docling-project.github.io/docling/

### Langfuse

-   Self-hosted pricing and license:
    https://langfuse.com/pricing-self-host
-   Self-hosting FAQ: https://langfuse.com/faq/all/self-hosting-langfuse
-   OSS vs Enterprise clarifications:
    https://langfuse.com/resources/engineering/clarifications
-   Enterprise license features:
    https://langfuse.com/self-hosting/license-key
-   General pricing: https://langfuse.com/pricing
-   Source repository: https://github.com/langfuse/langfuse

### n8n

-   License FAQ / permitted use cases:
    https://support.n8n.io/article/can-i-use-your-license-for-my-use-case
-   Queue mode and scaling:
    https://docs.n8n.io/hosting/scaling/queue-mode/
-   Security audit: https://docs.n8n.io/hosting/securing/security-audit/
-   Self-hosting documentation: https://docs.n8n.io/hosting/

### Supabase

-   Multi-tenant isolation guidance:
    https://supabase.com/kb/faqs/database/multi-tenant-isolation
-   Row Level Security:
    https://supabase.com/docs/guides/database/postgres/row-level-security

------------------------------------------------------------------------

**End of report**
