\# Wireframes (low-fidelity)



Low-fidelity layouts for the main UniServe screens. They show structure and content, not final styling. The React pages in Sprint 3 will follow these.



Screens: 1 Login and Register, 2 Student dashboard, 3 New complaint, 4 Complaint tracking, 5 Officer dashboard, 6 Admin dashboard.



\## 1. Login and Register



```

+------------------------------------------------------------+

| UniServe                                                   |

+------------------------------------------------------------+

|                                                            |

|                    Sign in to UniServe                     |

|                                                            |

|        Email      \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]         |

|        Password   \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]         |

|                                                            |

|                   \[        Login        ]                  |

|                                                            |

|                New here?  Register                         |

+------------------------------------------------------------+



Register page fields: Full name, Registration ID, Email,

Password, Confirm password, Role (Student / Faculty-Staff).

After login the user goes to the dashboard for their role.

```



\## 2. Student / Staff dashboard (FR-03, FR-04, FR-08, FR-09, FR-10)



```

+------------------------------------------------------------+

| UniServe | Dashboard | Complaints | Bookings | Maintenance  |

|                                  Announcements  (3)  Urwa v |

+------------------------------------------------------------+

|  +----------------+ +----------------+ +----------------+  |

|  | Open complaints| | Active bookings| | Maintenance    |  |

|  |       2        | |       1        | |       0        |  |

|  +----------------+ +----------------+ +----------------+  |

|                                                            |

|  My recent complaints                    \[+ New Complaint] |

|  +------+----------------------+-------+-------------+     |

|  | ID   | Title                | Dept  | Status      |     |

|  +------+----------------------+-------+-------------+     |

|  | #12  | Wi-Fi down in library| IT    | In Progress |     |

|  | #9   | Hostel water leakage | Hostel| Submitted   |     |

|  +------+----------------------+-------+-------------+     |

|                                                            |

|  Latest announcements                                      |

|  - Mid-term exam schedule released (Academics)             |

|  - Transport route change (Transport)                      |

+------------------------------------------------------------+

Notes: bell icon (3) opens in-app notifications (FR-11).

Lists support search, filter, sort and pagination (FR-12).

```



\## 3. New complaint (FR-04, FR-05)



```

+------------------------------------------------------------+

| New complaint                                              |

+------------------------------------------------------------+

|  Title        \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]   |

|  Description  \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]   |

|               \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]   |

|               \[\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_]   |

|  Attachment   \[ Choose file ]  (optional image or file)    |

|                                                            |

|               \[ Cancel ]            \[ Submit ]             |

+------------------------------------------------------------+

After submit:

&#x20; "Complaint #13 submitted. Routed to: IT (confidence 92%)"

&#x20; If confidence is below the threshold:

&#x20; "Sent to admin for review"  (manual triage queue)

```



\## 4. Complaint tracking (FR-06, FR-07)



```

+------------------------------------------------------------+

| Complaint #12: Wi-Fi down in library                       |

| Department: IT        Priority: Medium                     |

+------------------------------------------------------------+

| Submitted --> Assigned --> \[In Progress] --> Resolved --> Closed |

|                                                            |

| Status history                                             |

|  27 Nov 10:15  Submitted      by Urwa                      |

|  27 Nov 10:16  Assigned       by system (AI routing)       |

|  27 Nov 14:00  In Progress    by IT Officer                |

|                                                            |

| Comments                                                   |

|  IT Officer: Technician has been sent.                     |

|  \[ Write a comment...                      ] \[ Send ]      |

+------------------------------------------------------------+

```



\## 5. Department officer dashboard (FR-06, FR-08, FR-09)



```

+------------------------------------------------------------+

| UniServe | Assigned | Bookings | Maintenance      IT Officer v|

+------------------------------------------------------------+

|  Tabs:  \[ Assigned (4) ] \[ In Progress (2) ] \[ Resolved ]  |

|                                                            |

|  Search \[\_\_\_\_\_\_\_\_\_\_\_\_]  Filter: Priority v  Status v       |

|  +------+---------------------+----------+---------------+ |

|  | ID   | Title               | Priority | Action        | |

|  +------+---------------------+----------+---------------+ |

|  | #12  | Wi-Fi down, library | Medium   | \[Update]      | |

|  | #14  | Lab PC not booting  | High     | \[Accept]      | |

|  +------+---------------------+----------+---------------+ |

|                                                            |

|  Pending booking approvals                                 |

|  Seminar Hall, 02 Dec 10:00-12:00, Dr. Ali  \[Approve]\[Reject]|

+------------------------------------------------------------+

Update opens a panel: change status, add comment.

```



\## 6. Admin dashboard (FR-13, FR-14)



```

+------------------------------------------------------------+

| UniServe | Overview | Triage | Users | Facilities | Reports |

|                                                 Admin v    |

+------------------------------------------------------------+

|  +-----------+ +-----------+ +-----------+ +-----------+   |

|  | Complaints| | Avg. time | | AI routed | | Corrected |   |

|  |    128    | |  2.3 days | |    86%    | |    9%     |   |

|  +-----------+ +-----------+ +-----------+ +-----------+   |

|                                                            |

|  Complaints by department          Resolution time (weeks) |

|  IT        ########                  /\\    /\\              |

|  Hostel    #####                    /  \\\_\_/  \\\_\_           |

|  Transport ###                                             |

|                                                            |

|  Manual triage queue (low AI confidence)                   |

|  +-----+----------------------+------------+-----------+   |

|  | #15 | "Fan broken, noisy"  | Assign to: | \[Dept v]  |   |

|  +-----+----------------------+------------+-----------+   |

|                                                            |

|  \[ Export PDF report ]    Audit log    AI performance      |

+------------------------------------------------------------+

Admin corrections are stored so AI accuracy can be tracked.

```

