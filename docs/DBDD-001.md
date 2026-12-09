# Enterprise Employee Management Portal (HRMS)
## Database Design Document (DBDD / DRDD)
**Document ID:** HRMS-DBDD-001 | **Version:** 1.1 | **Date:** 09 December 2026  
**DBMS:** PostgreSQL 15+ | **Logical Model:** Relational, normalized transactional model with selective read models  
**Identifier Strategy:** UUID primary keys (`gen_random_uuid()`); human-readable `employee_number` as unique business key

---

## 1. Database Design Standards
- Use PostgreSQL UUID primary keys; `timestamptz` for instants; `date` for calendar dates; `time` for local shift times; explicit IANA timezone names.
- Use `numeric(14,2)` for monetary amounts and `CHAR(3)` ISO 4217 for currency.
- Do not hard-delete statutory, financial, approval, or audit evidence; use `status`/soft-delete and retention/legal-hold controls.
- Store binary documents and selfies in private object storage; store metadata, checksum, object key, and access classification in PostgreSQL.

## 2. Schema Organization
Schemas: `iam`, `core`, `org`, `leave`, `attendance`, `tax`, `expense`, `performance`, `lms`, `engagement`, `service_desk`, `workflow`, `notify`, `audit`.

## 3. Core & Enhanced Table Catalogue
*(Preserves all baseline tables from v1.0 and adds missing tables identified during cross-document alignment: `org.positions`, `org.reporting_relationships`, `tax.salary_documents`, `engagement.rewards`, and `engagement.reward_redemptions`.)*

| Table | Key Columns (type) | Constraints / Notes |
| :--- | :--- | :--- |
| `org.positions` | `id` uuid PK; `legal_entity_id` uuid FK; `department_id` uuid FK; `code` varchar(40); `title` varchar(150); `headcount_limit` int; `active` boolean | Unique `(legal_entity_id, code)`; supports vacant positions in org chart. |
| `org.reporting_relationships` | `id` uuid PK; `employee_id` uuid FK; `manager_employee_id` uuid FK; `relationship_type` varchar(20); `effective_from` date; `effective_to` date nullable | Supports primary and dotted-line/matrix reporting in interactive org chart. |
| `tax.salary_documents` | `id` uuid PK; `employee_id` uuid FK; `doc_type` varchar(40); `effective_date` date; `file_id` uuid; `issued_by` uuid FK; `issued_at` timestamptz | Stores metadata for CTC/compensation letters and salary-related documents. |
| `engagement.rewards` | `id` uuid PK; `code` varchar(50); `name` varchar(150); `points_cost` int; `active` boolean | Catalog of redeemable rewards. |
| `engagement.reward_redemptions` | `id` uuid PK; `employee_id` uuid FK; `reward_id` uuid FK; `points_spent` int; `status` varchar(30); `redeemed_at` timestamptz | Tracks reward redemption status and fulfillment. |

All other tables across `iam`, `core`, `leave`, `attendance`, `tax`, `expense`, `performance`, `lms`, `engagement`, `service_desk`, `workflow`, `notify`, and `audit` remain as defined in DBDD-001 v1.0, including append-only `leave.leave_ledger`, immutable `attendance.attendance_events`, versioned `tax.computation_runs`, `expense.receipts` with checksums, and anonymous `engagement.survey_responses` (no `employee_id` stored in anonymous mode).

## 4. Data Lifecycle, Backup & Acceptance Criteria
- Automated encrypted backups and point-in-time recovery (PITR) using WAL archiving.
- Retention schedules defined per record class with Legal/Privacy approval; location coordinates and selfie evidence require strict purpose limitation.
- All 12 database acceptance criteria (`DB-AC-01` through `DB-AC-12`) remain in effect.
