# PPG Phase 1 Competitor Study (D-012, OI-016)

**Date:** 30 November 2026
**Prepared by:** Claude Code (desk research, public sources only), at the Product Owner's request
**Status:** Research evidence for Product Owner review. **Not approved.** This report does not satisfy D-012, close OI-016 or complete Phase 1. Those are Product Owner decisions.
**Method:** Public web search and reading of public pages on 30 Nov 2026. No accounts were created, no logins were made and nothing was submitted. Page reading was done with an automated fetch tool; the quotes below are as that tool reported them. The Product Owner may wish to spot-check the key quotes against the live pages.

Evidence labels: **[F]** fact stated in a cited public source · **[O]** reasonable observation drawn from the sources · **[NPV]** not publicly verified (not found in the sources read; this does **not** mean the feature is absent) · **[A]** assumption.

---

## 1. Executive summary

1. **UMUCYO** is Rwanda's national public e-procurement system, operated by the Rwanda Public Procurement Authority (RPPA). Its use has been mandatory for public entities since July 2017. It is the only one of the four platforms with substantial public evidence. [F: S1, S4, S5, S6]
2. **e-Bid Rwanda** most likely refers to **bid.rw ("Ebid Rwanda")**, a private tender marketplace from Orion Systems & Design Ltd, with its IT backend operated by eeeBid Kft in Budapest. The name match is an observation and needs Product Owner confirmation. On the access date it listed no tenders. [F: S9, S10; O]
3. **Irembo Procure** (procure.iremboinc.com) is a digital procurement platform that "connects internal teams with vendors". It appears to be Irembo's own buyer-side procurement system, not a multi-organization marketplace. Whether it is offered to other organizations is not publicly verified. [F: S12; O]
4. **P2P-Tugure could not be identified.** Four searches, including extended searches, found no public trace of a platform with this name. Its identity, operator and URL are needed from the Product Owner. [F: search results; see §6]
5. **Gap observation:** none of the public evidence describes a platform built for donor- or partner-overseen non-government organizations (FCP-like) with configurable policy profiles, external oversight such as the PF role, physical-original checks at an in-person opening, or two-stage delivery acceptance. This is a gap in the **evidence**. It does not prove that no such platform exists. [O]
6. **Offline:** no platform publicly documents offline or low-connectivity operation. UMUCYO's FAQ requires "a computer system … and an internet connection". PPG's established offline requirement therefore has no local precedent to copy and must be designed deliberately. [F: S2; O]
7. **Sufficiency:** the evidence is **sufficient for UMUCYO**, **partial for bid.rw and Irembo Procure**, and **absent for P2P-Tugure**. My recommendation is in §8.

---

## 2. Four-platform comparison matrix

| Dimension | UMUCYO | e-Bid Rwanda (bid.rw, identification to be confirmed) | Irembo Procure | P2P-Tugure |
|---|---|---|---|---|
| **Purpose, ownership, intended users** | National e-procurement system run by RPPA [F: S1, S4]. "used by all national and local government agencies" [F: S4]. 1,194 agencies, more than 13,800 suppliers and 26,800 contracts awarded (June 2024) [F: S5]. Mandatory for public tenders from July 2017 [F: S6]. Benchmarked on South Korea's KONEPS [F: S4] | Private tender marketplace; "Product by ORION SYSTEMS & DESIGN LTD" [F: S9]. Backend "operated by the eeeBid Kft (seat: H-1051 Budapest …)" [F: S10]. Users: procuring entities and bidders [F: S10]. Public, private or NGO buyer focus [NPV] | "Irembo Procure - Procurement Made Easy", a "Digital Procurement Platform" that "connects internal teams with vendors" [F: S12]. Legal owner not stated on the page [F: S12]. Appears to serve Irembo's own procurement [O]. Offered to other organizations [NPV] | Not identified [NPV] |
| **Procurement methods and thresholds** | The single-source method is referenced in the FAQ (answer blank) [F: S2]. Thresholds [NPV] | "open or closed invitation to bids" [F: S10]. Thresholds [NPV] | [NPV] | [NPV] |
| **Planning, publication, supplier discovery** | Advertisement listing in the bidding menu [F: S2]. Open data covers "the planning, tender, award and contracting stages" [F: S4] | Free tender-notice posting for procuring entities; automatic matching of adverts to bidders by expertise; email alerts [F: S9]. **0 tenders listed on the access date** [F: S9] | Purchase requests through a "multi-level approval chain — from Head of Division to Procurement Manager" [F: S12]. Vendor notifications matched to expertise [F: S12] | [NPV] |
| **Supplier registration and participation** | Register with RDB first [F: S1]. Online registration linked to a GovCA digital certificate; approved by Umucyo's registration administrator [F: S2] | Upload "scanned version of the required duly signed documents"; report changes "within 15 days" [F: S10] | "Create your vendor account … We review your details and grant platform access once approved" [F: S12] | [NPV] |
| **Bid submission, confidentiality, opening** | "All bids will be submitted online"; late bids "rejected by the e-procurement umucyo system automatically"; "Bids will also be opened automatically by the e-procurement umucyo system on the date and time indicated" (Dec 2020 notice) [F: S7]. Bid security from a bank or insurer is linked to the system [F: S7]. "ensuring security of bids" (no technical detail) [F: S1]. Encryption [NPV] | Electronic upload; bids "binding and irrevocable" until expiry; changes allowed until close [F: S10]. "Bidders have no information about the identity of the other bidders" [F: S10]. Opening procedure and encryption [NPV] | "Upload your proposal and pricing directly on the platform" [F: S12]. Confidentiality and opening [NPV] | [NPV] |
| **Evaluation, approvals, award and contract publication** | Award and contract data published as OCDS open data with API [F: S4]. Evaluation workflow details [NPV] in the sources read | "The Procuring entity reserves the exclusive right for the selection of the winning Bidder" [F: S10]. Approvals and award publication [NPV] | Internal multi-level approval for purchase requests; contracts and invoices on the platform [F: S12]. Award publication [NPV] | [NPV] |
| **Transparency, auditability, complaints** | OCDS portal (ocds.umucyo.gov.rw), downloads and API [F: S4]. Appeals to the RPPA Director General: forwarded to Legal Affairs "within 2 days", recommendation "within 15 days" [F: S3]. Debarred firms published on the RPPA website, in Umucyo and in a newspaper [F: S3]. TI-Rwanda complaints call centre [F: S4]. Audit trail [NPV] | Links to a "Blacklisted Companies" page [F: S9]. Electronic records treated as evidence [F: S10]. Third-party attacks treated as force majeure [F: S10]. Complaints [NPV] | "full audit trails" (operator's claim) [F: S12]. Complaints [NPV] | [NPV] |
| **Fees, payments, financial responsibility** | Example notice: bidding document "non-refundable fee of ten Thousand Rwandan francs (10,000 RWF)" paid to "RRA non-fiscal revenue accounts in Commercial Banks linked with the … umucyo system" [F: S7]. Whether this applies to all tenders [NPV]. Supplier registration fee [NPV] | Free posting for procuring entities [F: S9]; "free access" to tender postings [F: S11]. No refund of bid-preparation costs [F: S10]. Supplier fees [NPV] | Invoices submitted on the platform; "payment follows according to agreed timelines" [F: S12]. Vendor fees [NPV] | [NPV] |
| **Accessibility, usability, language** | Call centre 3131, email, user guides in the Help menu, training on request, eLearning [F: S2, S3]. Cyber-café owners trained during rollout [F: S1]. RPPA site shows an English selector [F: S1/S2]. Umucyo interface languages [NPV] | User manuals and FAQ linked [F: S9]. Languages [NPV] | FAQ sections present but no answers extracted [F: S12]. Languages [NPV] | [NPV] |
| **Mobile, low connectivity, offline** | Requires "a computer system … and an internet connection"; Windows; Chrome, Firefox, Internet Explorer; certificate signing "not guaranteed to behave normally" otherwise [F: S2]. RPPA Director General: "We didn't struggle in terms of connectivity" [F: S5]. Mobile app and offline [NPV] | [NPV] | [NPV] | [NPV] |

---

## 3. Evidence and source register

All sources were accessed on **30 November 2026**.

| ID | Source | Type | Result |
|---|---|---|---|
| S1 | https://www.rppa.gov.rw/e-procurement | RPPA (official). 2016 announcement, written in the future tense | Read |
| S2 | https://www.rppa.gov.rw/faqs | RPPA (official) | Read. Some answers were blank (FAQ 8, FAQ 10) |
| S3 | https://www.rppa.gov.rw/services | RPPA (official) | Read |
| S4 | https://www.open-contracting.org/2024/11/13/rwanda-a-new-open-contracting-portal-to-promote-effective-and-inclusive-procurement/ | Open Contracting Partnership, 13 Nov 2024 | Read |
| S5 | https://www.open-contracting.org/2024/06/03/strengthening-public-procurement-in-africa-a-conversation-with-joyeuse-uwingeneye/ | OCP interview with the RPPA Director General, 3 Jun 2024 | Read |
| S6 | https://www.newtimes.co.rw/article/139254/News/compulsory-public-e-procurement-takes-effect-in-july/amp | The New Times, 28 Mar 2017 | Read |
| S7 | https://www.newtimes.co.rw/article/182320/supply-of-vehicles-to-rra-lot-1-supply-of-minibus/amp | Published tender notice (RRA), 9 Dec 2020 | Read |
| S8 | https://www.umucyo.gov.rw/ | Official system | Loaded, but it is a frameset with no public text |
| S9 | https://www.bid.rw/ | Operator site | Read |
| S10 | https://www.bid.rw/terms | Operator terms | Read |
| S11 | https://www.bid.rw/faq | Operator FAQ | Loaded; FAQ answers not in the extracted text |
| S12 | https://procure.iremboinc.com/ | Operator landing page | Read (landing page only) |
| S13 | https://www.ktpress.rw/2026/02/rwanda-turns-public-spending-into-a-startup-engine/ | KT Press, 16 Feb 2026 | Read. Context only: mentions an unnamed "AI-powered procurement platform … developed by a local startup"; no name is given |
| — | worldbank.org feature on Rwanda e-procurement (2018) | — | **Failed** (HTTP 404). Not used |
| — | jobinrwanda.com Irembo tender notices (2) | — | **Failed** (HTTP 403). Not used |
| — | projects.worldbank.org OP00222297 | — | Loaded without the notice body. Not used |

**Searches for P2P-Tugure that returned no relevant result:** "P2P-Tugure"/"Tugure" procurement Rwanda; Tugure Rwanda app procurement suppliers (extended); "P2P Tugure" / tugure.rw / tugure.com (extended); Tugure procure-to-pay Rwanda (extended).

---

## 4. User gaps and PPG differentiation

These are observations from public evidence. Each needs validation with real users and organizations.

| # | Possible gap | Evidence | PPG relevance |
|---|---|---|---|
| G1 | **Non-government, partner-overseen procurement.** UMUCYO serves public entities under public procurement law. bid.rw is an open marketplace. Irembo Procure appears to serve a single organization | S1–S6, S9–S12 [O] | PPG's target, FCPs overseen by a PF under a partner profile, is not described by any source. [A] Whether FCPs are covered by public procurement law or use UMUCYO must be validated |
| G2 | **Configurable per-organization policy** (thresholds, methods, approval chains, fees) | Not found in any source [NPV] | Core PPG principle (Constitution §3.9; D-004) |
| G3 | **External oversight role** (PF) across many organizations | Not found [NPV] | D-044, BR-PF-08 to BR-PF-12 |
| G4 | **In-person opening with physical-original checks** linked to sealed online submissions | UMUCYO opens automatically [F: S7]. Others [NPV] | D-045, BR-OPN-11 to BR-OPN-15. PPG combines an online sealed submission with a human opening event, which differs from UMUCYO's automated opening |
| G5 | **Two-stage delivery acceptance** (Accountant verification, then PD acceptance) | Not found [NPV] | BR-DEL-03 to BR-DEL-05 |
| G6 | **Offline / intermittent connectivity** | UMUCYO requires a computer and internet [F: S2]. Others [NPV] | Established PPG requirement. No local precedent found |
| G7 | **Payment model:** DAO paid directly to the FCP, with PPG holding evidence only | UMUCYO collects document fees to government revenue accounts linked to the system [F: S7] | D-048 (universal: PPG never processes DAO funds). This differs from UMUCYO's integrated fee model |
| G8 | **Data residency** | bid.rw backend operated from Budapest [F: S10] | OI-034 and OI-017 (hosting and data protection) |

**Possible differentiation for PPG** (no uniqueness is claimed): G1 to G6 together, namely governance for partner-overseen organizations with configurable policy, external oversight, a hybrid online/physical opening, two-stage acceptance and offline capability. The evidence shows that this combination is **not publicly documented** for the platforms studied. It does not show that no other platform offers it, and platforms outside Rwanda were not studied.

**Practices worth learning from** (observations, not decisions):
- A deadline enforced by the server, with late bids rejected automatically (UMUCYO) [F: S7]. This is consistent with BR-BID-07 (PROPOSED).
- Open contracting data in OCDS format, downloadable and with an API (UMUCYO) [F: S4]. Relevant to OI-010 (disclosure).
- Public debarment and blacklist publication (UMUCYO/RPPA, bid.rw) [F: S3, S9]. Relevant to candidate #13 (exclusions).
- Supplier identity anchored in national registration (RDB) and digital certificates (GovCA) [F: S1, S2]. Relevant to OI-023 and OI-021.
- Training and assisted access through cyber cafés during rollout [F: S1].

---

## 5. Architecture implications

These are inputs for Phase 3 and Phase 4. **No architecture or stack decision is made here.**

1. **Sealed-bid confidentiality.** Rwanda's national practice is server-enforced deadlines with system-controlled release [F: S7]. PPG adds a human opening session (BR-OPN-01, BR-BID-11 PROPOSED). The design must ensure content cannot be released before the deadline **and** is released only by an authorized opening session. OI-018 remains P0 for the module.
2. **Offline operation and synchronization.** No competitor evidence offers a pattern to follow (G6), so PPG must design for it from the foundation:
   - an offline-capable client with encrypted local storage;
   - a sync queue made of append-only events;
   - authorization and tenant scope re-checked on the server at sync;
   - server time as the authority;
   - idempotency keys;
   - explicit conflict handling.
   Submissions and sealed-content access stay online-only (V2 §3.2, PROPOSED). **Implication for OI-017:** the stack must be assessed for offline-first client support. That capability is hard to add later.
3. **Multi-tenancy.** UMUCYO is one jurisdiction with many entities. bid.rw is a multi-buyer marketplace. Irembo Procure appears to be single-organization [O]. PPG needs per-tenant policy profiles plus cross-tenant oversight (PF) and supplier accounts spanning tenants (BR-ORG-07 PROPOSED). Tenant isolation must be enforced at the API, database and storage layers (BR-ORG-01, BR-ROLE-01).
4. **Audit trails.** The competitors claim or publish audit and open data (S4, S12). PPG's append-only audit (BR-AUD-01 to BR-AUD-03) and tamper evidence (BR-AUD-04 PROPOSED; candidate #10) remain to be designed. An OCDS-compatible export could be considered under OI-010.
5. **Governance and payments.** D-048 rules out processing funds. Integrating with an organization-approved payment channel for **verification only** stays OPEN (BR-FEE-14, OI-101). UMUCYO's bank-linked payment shows that such integrations exist in Rwanda [F: S7]. Whether any is available to FCPs is [NPV].
6. **Identity and signatures.** UMUCYO uses PKI certificates (GovCA) to sign [F: S2]. Whether PPG needs electronic signatures for submissions is an open question for OI-021 and OI-023.
7. **Hosting and data residency.** One competitor's backend is abroad [F: S10]. PPG's hosting choice (OI-017) and data protection (OI-034) should state where the data is held.

---

## 6. Limitations and unresolved questions

**Limitations:**
- Desk research only, from public pages. No hands-on use, because creating accounts and logging in were prohibited. UMUCYO's public landing page has no readable content (S8), so its internal workflows are known only from secondary sources.
- Several pages failed to load or were incomplete (see §3). Page content was extracted by an automated tool.
- Only the four named platforms were studied. Regional and international platforms were not.
- Some sources are old: S1 (2016) and S6 (2017). The newest are S4 and S5 (2024) and S13 (2026).

**Questions for the Product Owner and for validation:**
1. **P2P-Tugure:** what is it (URL, operator, where it was first referenced)? Without this, one of D-012's four named platforms cannot be studied.
2. **e-Bid Rwanda:** is it bid.rw (Orion Systems & Design Ltd)?
3. **Irembo Procure:** was it intended as a competitor (a product offered to other organizations) or as a reference example of an organization's own procurement system?
4. Do FCPs, as church-based partner organizations, fall under Rwanda's public procurement law or UMUCYO? [A: probably not, but unverified]
5. Are FCP suppliers typically registered with RDB, GovCA or UMUCYO? Could PPG reuse those identities?
6. What connectivity do FCP sites (offices, opening rooms, delivery sites) and suppliers actually have? This determines the offline scope (Phase 3).
7. Would FCPs and Compassion value OCDS-style open data, or is disclosure restricted (OI-010)?

---

## 7. Governance status

- D-012 **is not** marked satisfied. OI-016 **is not** closed. Phase 1 **is not** declared complete.
- No architecture or stack decision was made. No governance document was changed by this study.

## 8. Recommendation on sufficiency for Phase 1 exit

The Roadmap Phase 1 exit requires an "evidence-based competitor matrix, user gaps, differentiated product scope and architecture implications approved by Product Owner".

- **Sufficient:** UMUCYO, which is the dominant and mandated national platform.
- **Partial:** bid.rw and Irembo Procure. Their identification or role needs confirmation (questions 2 and 3).
- **Insufficient:** P2P-Tugure, which was not identified.

**Recommendation:** the evidence is **not yet sufficient for Phase 1 exit as D-012 is written**, because one of the four named platforms is unidentified. Shortest path:
- (a) The Product Owner supplies P2P-Tugure's identity and confirms questions 2 and 3. A short follow-up study then updates this report.
- (b) If P2P-Tugure cannot be identified, the Product Owner may decide whether Phase 1 can exit with that limitation recorded. That decision is the Product Owner's alone.

Questions 4 to 7 are for validation with users in Phase 3. They need not block Phase 1 exit.
