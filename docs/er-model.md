# LendLoop — Logical data model

The proposed model has six tables. A listing represents one physical tool. A request records what a borrower asked for and the lender's decision. A loan records the agreement and its return. Keeping the request separate from the loan lets the lender retain the decision after access to the returned loan ends.

The [domain model](domain-model.md) describes the lifecycles. This document describes the data needed to support them. The [Convex schema](../convex/schema.ts) shows what is implemented today.

## Scope and status

| Status | What it covers |
| --- | --- |
| Required | The [assignment](assignment.md) defines access, lending, administration and automation requirements. |
| Project decision | [BR-06](business-rules.md#br-06--removing-a-listing) and [BR-07](business-rules.md#br-07--returns) settle listing removal and access to loan history. |
| Proposed | The table structure, keys and storage choices below are a design proposal. Rules marked **Proposed** in the [business rules](business-rules.md) keep that status here. |
| Implemented | Stage 3 stores `listings`, `borrowRequests` and `loans`. A separate calendar row refreshes subscriptions at midnight UTC. The [transition notes](#transition-from-stage-1) identify the gaps. |

## Entity relationships

Read each line from left to right. For example, one owner can have zero or more listings, and each listing has exactly one owner. An approved request must have exactly one loan. Pending and declined requests have none.

```mermaid
erDiagram
    users ||..o{ listings : owns
    users ||..o{ borrowRequests : submits
    listings ||..o{ borrowRequests : receives
    borrowRequests ||..o| loans : authorizes
    listings ||..o{ loans : identifies
    borrowRequests ||--o{ requestNotifications : triggers
    loans ||--o{ overdueReminders : generates

    users {
        string clerkSubject PK
        enum role
        boolean trustedLender
    }
    listings {
        id id PK
        string ownerId FK
        string name
        string category
        string condition
        string description
        boolean published
    }
    borrowRequests {
        id id PK
        id listingId FK
        string borrowerId FK
        string borrowerName "optional"
        date startDate
        date endDate
        enum status
    }
    loans {
        id id PK
        id requestId FK, UK
        id listingId FK
        date startDate
        date dueDate
        timestamp returnedAt "optional"
    }
    requestNotifications {
        id requestId PK, FK
        enum event PK
        enum deliveryStatus
        timestamp sentAt "optional"
    }
    overdueReminders {
        id loanId PK, FK
        date reminderDate PK
        enum deliveryStatus
        timestamp sentAt "optional"
    }
```

**PK** means primary key, **FK** means foreign key and **UK** means unique key. Multiple PK fields in one table form a single composite key. Solid lines indicate that the parent's key forms part of the child's primary key. Dashed lines indicate that the child has an independent key.

## Data dictionary

Fields are required unless marked optional. An `id` is a stable record identifier. A `date` is a calendar day, initially in UTC. A `timestamp` identifies an instant. These are logical types and keys. The storage engine may also assign its own document IDs.

### `users`

One row per participating Clerk account. Clerk manages authentication. LendLoop stores only the account reference and application permissions.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `clerkSubject` | String | PK. The verified subject from the configured Clerk issuer. This key assumes a single issuer. |
| `role` | Enum | `user` by default or `admin`. Only a trusted backend operation can grant administrator access. |
| `trustedLender` | Boolean | Defaults to `false`. An administrator can grant this designation. It adds no permissions. |

Lender and borrower describe participation in a transaction. One user can act in both capacities across different listings. Guests have no row.

### `listings`

One row per physical tool. Two identical drills can have the same name and category and still be borrowed independently.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `id` | ID | PK. Identifies the individual tool throughout its lending history. |
| `ownerId` | String | FK to `users.clerkSubject`. Assigned from the authenticated caller and fixed for the life of the listing. |
| `name` | String | Nonblank tool name shown in both catalogs. |
| `category` | String | Nonblank label used for filtering. Categories have no independent attributes in the current requirements. |
| `condition` | String | Nonblank description of the tool's condition. |
| `description` | String | Short, nonblank description supplied by the owner. |
| `published` | Boolean | Initially `true`. Set to `false` on owner deletion or administrator removal. |

Retain unpublished rows so past requests and loans still identify the tool and lender. The model uses the current tool name in history. Preserving the original wording of every listing would require a separate history requirement.

### `borrowRequests`

One row per submission, including requests that are later declined.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `id` | ID | PK. Identifies this submission even if the borrower requests the same dates again. |
| `listingId` | ID | FK to `listings.id`. Identifies the requested tool and, through it, the lender. |
| `borrowerId` | String | FK to `users.clerkSubject`. Assigned from the authenticated caller. The proposed policy excludes the listing owner. |
| `borrowerName` | String, optional | Display name from the verified identity at submission. Only the owner sees this label in incoming requests. |
| `startDate` | Date | First requested day, inclusive. Must be today or later at submission and approval. |
| `endDate` | Date | Last requested day, inclusive. Must be on or after `startDate`. |
| `status` | Enum | Initially `pending`. The only final decisions are `approved` and `declined`. |

### `loans`

One row per approved request. A listing can have many loans over time.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `id` | ID | PK. Stable reference for returns and reminders. |
| `requestId` | ID | Unique FK to `borrowRequests.id`. Identifies the approval and borrower. |
| `listingId` | ID | FK to `listings.id`. Must equal the approved request's `listingId`. |
| `startDate` | Date | Agreed first day, copied from the request's `startDate`. |
| `dueDate` | Date | Agreed last day, copied from the request's `endDate`. |
| `returnedAt` | Timestamp, optional | Absent while outstanding. Set once when the lender confirms the return. |

The direct listing reference and agreed dates let the catalog check availability without reading borrower details. Approval copies all three values from the request in one transaction. They cannot be edited independently. The lender comes from the listing and the borrower comes from the request.

### `requestNotifications`

One row per request event. The composite key `(requestId, event)` identifies the same notification across retries.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `requestId` | ID | PK part and FK to `borrowRequests.id`. |
| `event` | Enum | PK part. `submitted` targets the lender. `approved` or `declined` targets the borrower. |
| `deliveryStatus` | Enum | `pending`, `sent` or `failed`. Tracks delivery separately from the request decision. |
| `sentAt` | Timestamp, optional | Present exactly when delivery is recorded as `sent`. |

A request can generate one submission notification and at most one decision notification. The event preserves what happened even after the request changes status.

### `overdueReminders`

One row per overdue loan per reminder day. The composite key `(loanId, reminderDate)` distinguishes a retry from the next day's reminder.

| Field | Type | Meaning and constraints |
| --- | --- | --- |
| `loanId` | ID | PK part and FK to `loans.id`. The recipient is the borrower on the associated request. |
| `reminderDate` | Date | PK part. Day of the original daily check, preserved across retries. |
| `deliveryStatus` | Enum | `pending`, `sent` or `failed`. Tracks the outcome for this day only. |
| `sentAt` | Timestamp, optional | Present exactly when delivery is recorded as `sent`. |

## Derived values

Compute these values from stored facts using the [neighborhood calendar](business-rules.md#br-03--dates). This avoids updating every loan at midnight.

| Value | Derivation |
| --- | --- |
| Outstanding loan | `returnedAt` is absent. This includes scheduled loans. |
| Loan status | If returned, **returned**. Otherwise **scheduled** before `startDate`, **active** through `dueDate` inclusive, then **overdue**. |
| Available for a range | The listing is published, has no overdue loan and has no outstanding loan where `loan.startDate <= requestedEnd` and `loan.dueDate >= requestedStart`. Pending requests reserve nothing. |
| Available today | Apply the range rule with both endpoints set to today. |
| Recent activity | For optional US-21, read the relevant notification and reminder rows under the same access rules as their parent records. |

For example, on June 8 a drill reserved for June 10–12 is available today. The owner cannot delete it because the scheduled loan is already outstanding. On June 13, if it is still unreturned, it blocks even a request for July.

## Integrity and access rules

Every foreign key must resolve to an existing record. Reject writes that would leave a dangling reference. The backend must also enforce the following rules on direct calls. Story IDs refer to the [acceptance criteria](user-stories.md).

| Business rules | Stories | Enforcement |
| --- | --- | --- |
| [BR-01](business-rules.md#br-01--public-access), [BR-02](business-rules.md#br-02--permissions) | US-01–05, US-07, US-17 | Guests receive only the name and category of available tools. Signed-in users can filter all published listings and see trust designations. Verify identity, ownership and role on each protected operation. Only owners can edit their listings. |
| [BR-03](business-rules.md#br-03--dates), [BR-04](business-rules.md#br-04--availability), [BR-05](business-rules.md#br-05--requests-and-approval) | US-09–13 | Only the owner can approve or decline a pending request. Check dates and availability at submission. Repeat those checks in the transaction that approves the request and creates its loan. If two requests overlap for the same tool, at most one approval can succeed. A failed approval leaves the request pending. |
| [BR-06](business-rules.md#br-06--removing-a-listing) | US-06, US-08, US-15 | Owners may delete only without outstanding loans. Administrators may remove any listing. Block new requests in both cases. Under the proposed policy, decline pending requests and notify their borrowers. Keep removed listings in **My listings** only while loans remain outstanding. |
| [BR-07](business-rules.md#br-07--returns) | US-06, US-10–11, US-14, US-16, US-21 | Under the proposed policy, only the lender can confirm an active or overdue loan's return. Keep the request approved and the publication flag unchanged. End lender access to the loan and its reminders immediately. Borrowers retain their loans and administrators can view all loans. Only the borrower and lender can read the request itself. |
| [BR-08](business-rules.md#br-08--notification-recipients) | US-18–19 | Record a notification only for a committed submission or decision. Resolve its recipient from the event and send only the required delivery data. |
| [BR-09](business-rules.md#br-09--daily-reminders), [BR-10](business-rules.md#br-10--workflow-safeguards) | US-18–21 | Verify signatures before disclosing data or accepting changes. Remind only for overdue loans. Reuse the delivery key on retries, keep successful outcomes intact and surface failures for recovery. |

**Delivery reliability.** A unique key prevents duplicate rows. To prevent duplicate messages, the workflow must also remember successful sends. If n8n sends a June 13 reminder but the write-back fails, retain the June 13 key and delivery time and retry only the write-back, even after midnight. The June 14 check can send a new reminder if the loan is still overdue. Keep signing secrets outside these tables.

## Transition from Stage 1

| Current implementation | Proposed next change |
| --- | --- |
| [Session](../convex/session.ts) returns the Clerk subject. [Listings](../convex/schema.ts) store a string `ownerId`. | Create the local user row before its first dependent write. Resolve the owner from the verified subject. Give the fictional seed lender a matching development fixture. |
| Approval and the [seed](../convex/seed.ts) link each new loan to an approved request. The schema accepts a missing `requestId` for pre-Stage 3 demo data. | Run `npm run seed` to backfill the original ladder loan before making the field mandatory across deployments. |
| The [public catalog](../convex/catalog.ts) already derives today's availability from listings and loans. | Keep the two-field public response when adding the Trusted Lender designation to signed-in listings. |
| There are no delivery tables yet. | Add notification and reminder records with the workflows. Verify retry behavior before exposing activity history. |
