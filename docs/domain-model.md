# LendLoop — Domain model

Ana lists a drill. Bruno requests it for June 10–12. When Ana approves, the request records her decision and a loan tracks the agreed dates and eventual return. When Ana gets the drill back, she closes the loan. She can lend the same drill again using the same listing.

This model uses the terms in the [glossary](glossary.md) and the assumptions in the [business rules](business-rules.md). It describes the domain independently of how Convex stores the data.

## Relationships

```mermaid
erDiagram
    USER ||--o{ LISTING : owns
    USER ||--o{ BORROW_REQUEST : submits
    LISTING ||--o{ BORROW_REQUEST : receives
    BORROW_REQUEST ||--o| LOAN : creates
    BORROW_REQUEST ||--o{ REQUEST_NOTIFICATION : triggers
    LOAN ||--o{ OVERDUE_REMINDER : generates
```

| Entity | Information it represents |
| --- | --- |
| User | Clerk identity, account role, and Trusted Lender designation |
| Listing | One physical tool, its owner, name, category, condition, description, and publication status |
| Borrow request | Listing, borrower, requested dates, and the lender's decision |
| Loan | Approved request, agreed start and due dates, and the time of return if recorded |
| Request notification | Request event, recipient, delivery status, and time of delivery if successful |
| Overdue reminder | Loan, reminder day, delivery status, and time of delivery if successful |

The listing owner is the lender. The user who submitted the request is the borrower. A listing can have many loans over time through different requests. Only an approved request has a loan, and it has exactly one.

## Borrow request lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending : Borrower submits
    Pending --> Approved : Lender approves
    Pending --> Declined : Lender declines
    Pending --> Declined : Listing removed
    Approved --> [*]
    Declined --> [*]
```

Approval creates the loan. A declined request remains visible in request history. If the dates become unavailable before approval, the request stays pending until declined or until approval is possible under [BR-05](business-rules.md#br-05--requests-and-approval).

## Loan lifecycle

```mermaid
stateDiagram-v2
    [*] --> Scheduled : Starts later
    [*] --> Active : Starts today
    Scheduled --> Active : Start date arrives
    Active --> Overdue : Due date passes
    Active --> Returned : Lender confirms return
    Overdue --> Returned : Lender confirms return
    Returned --> [*]
```

The proposed model derives the loan's status from its dates and return record. Evaluate the rows in order using the [neighborhood calendar](business-rules.md#br-03--dates).

| Status | Condition |
| --- | --- |
| Returned | The lender recorded a return. |
| Scheduled | Today is before the start date. |
| Active | Today falls between the start and due dates, inclusive. |
| Overdue | Today is after the due date. |

The dates describe the agreement. The app does not track physical pickup. If a late return affects a later booking, the tool stays unavailable and the later agreement remains on record.

## How the personal views use the model

| View | What the user sees |
| --- | --- |
| **My listings** | The lender's listings, today's availability, and outstanding loans. The lender can record returns here for active and overdue loans. |
| **My requests** | The borrower's requests and, for each approval, the loan's due date and status, including returns. |
| **Incoming requests** | Requests for the lender's tools, with the borrower, requested dates, and decision. The lender can approve or decline pending requests here. |

For example, if an administrator removes Ana's listing while Bruno has her drill, Ana can still record the return in **My listings**. Once she does, the loan disappears from her view. If no other loans are outstanding, the removed listing disappears too. Bruno still sees the return in **My requests**.

For [US-21](user-stories.md#us-21--view-automation-activity), request notifications follow the request. Loan reminders follow the loan and share its [visibility rules](business-rules.md#br-07--returns).
