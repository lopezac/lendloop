# LendLoop — Glossary

| Term | Definition |
| --- | --- |
| Guest | An unauthenticated visitor who can browse the names and categories of available tools. |
| User | A signed-in member of LendLoop. |
| Lender | A user who offers a tool they own for others to borrow. |
| Borrower | A user who requests or borrows another user's tool. |
| Administrator | A user who can remove any listing, view all loans, and mark lenders as trusted. |
| Trusted Lender | A lender whom an administrator has designated as trusted. |
| Tool | A physical item that a user can offer for lending through a listing. |
| Listing | A publication that represents a single tool offered for lending. It contains the tool's details and identifies its owner. |
| Availability | Whether a tool can be borrowed today or for a particular date range. See [BR-04](business-rules.md#br-04--availability). |
| Borrow request | A request to borrow a specific tool for a date range. |
| Loan | An agreement created when a lender approves a borrow request. |
| Outstanding loan | A scheduled, active, or overdue loan. A loan stops being outstanding when the lender records its return. |
| Due date | The last day on which the borrower can return the tool on time. |
| Overdue loan | A loan past its due date with no recorded return. |
| Request notification | A message to the lender about a new request or to the borrower about a decision. |
| Overdue reminder | A daily message asking the borrower to return an overdue tool. |
| Automation activity | The history of notifications and reminders associated with a request or loan. |

## Roles and permissions

The [assignment](assignment.md#roles-and-permissions) defines two account roles, `user` and `admin`. In the [user stories](user-stories.md), **lender** and **borrower** describe how a user participates in a particular request or loan. For example, Ana can lend her drill to Bruno and borrow his ladder using the same account.

Under the [proposed rules](business-rules.md#br-02--permissions), **Trusted Lender** grants no additional permissions. The [domain model](domain-model.md) shows how users, listings, requests, and loans relate to each other.
