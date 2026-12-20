#!/usr/bin/env python3
"""Draw the report diagrams (PNG) for the UniServe final report.

Run:  python docs/reports/final/diagrams.py
Output: docs/reports/final/diagrams/*.png
"""

from __future__ import annotations

import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "diagrams")

INK = "#1f2430"
MUTED = "#5b6270"
LINE = "#8a909c"
# Fill / edge pairs, one per role a box plays in a diagram.
BLUE = ("#e8f0fe", "#3b6fd8")
GREEN = ("#e6f4ea", "#2f8a4c")
AMBER = ("#fff4e0", "#c98a12")
RED = ("#fdecea", "#c8423b")
GRAY = ("#f1f3f5", "#7a818c")
VIOLET = ("#f1ecfd", "#7552c9")


def canvas(w: float, h: float):
    fig, ax = plt.subplots(figsize=(w, h), dpi=200)
    ax.set_xlim(0, w * 10)
    ax.set_ylim(0, h * 10)
    ax.axis("off")
    fig.patch.set_facecolor("white")
    return fig, ax


def box(ax, x, y, w, h, title, sub=None, color=BLUE, size=10, bold=True):
    fill, edge = color
    ax.add_patch(
        FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.25,rounding_size=1.2", fc=fill, ec=edge, lw=1.4)
    )
    if sub:
        ax.text(x + w / 2, y + h * 0.62, title, ha="center", va="center", fontsize=size, color=INK,
                fontweight="bold" if bold else "normal")
        ax.text(x + w / 2, y + h * 0.3, sub, ha="center", va="center", fontsize=size - 2.5, color=MUTED,
                linespacing=1.25)
    else:
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center", fontsize=size, color=INK,
                fontweight="bold" if bold else "normal", linespacing=1.25)


def arrow(ax, p1, p2, label=None, color=LINE, style="-|>", rad=0.0, lo=(0, 0), size=8, ls="-"):
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle=style, mutation_scale=12, color=color, lw=1.3,
                                 connectionstyle=f"arc3,rad={rad}", linestyle=ls, shrinkA=2, shrinkB=2))
    if label:
        mx, my = (p1[0] + p2[0]) / 2 + lo[0], (p1[1] + p2[1]) / 2 + lo[1]
        ax.text(mx, my, label, ha="center", va="center", fontsize=size, color=MUTED,
                bbox=dict(fc="white", ec="none", pad=1.2))


def save(fig, name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    fig.savefig(path, bbox_inches="tight", pad_inches=0.15)
    plt.close(fig)
    print("wrote", path)


def architecture():
    fig, ax = canvas(12, 7.2)
    # Tier 1
    box(ax, 4, 52, 34, 15, "Browser: React 19 SPA",
        "Vite · Redux Toolkit (auth, UI)\nTanStack Query (server data) · Tailwind", BLUE)
    box(ax, 44, 52, 30, 15, "Role-based layouts",
        "Landing · member dashboard\nadmin-only console", BLUE)
    box(ax, 80, 52, 36, 15, "Axios API client",
        "Bearer JWT on every call\nauto refresh on 401 · /api base URL", BLUE)
    ax.text(4, 69.5, "PRESENTATION TIER", fontsize=8.5, color=MUTED, fontweight="bold")

    # Tier 2
    ax.text(4, 45.5, "APPLICATION TIER  (NestJS 12, TypeScript, REST, global prefix /api)", fontsize=8.5,
            color=MUTED, fontweight="bold")
    box(ax, 4, 30, 112, 13, "Request pipeline",
        "Helmet + CORS allow-list  →  Throttler (120/min, auth 10/min)  →  JwtAuthGuard  →  RolesGuard"
        "  →  ValidationPipe (whitelist)", VIOLET, size=10)
    mods = ["Auth", "Complaints", "Bookings", "Events", "Past papers", "Reviews", "Maintenance",
            "Transport", "Commute", "Lost & found", "Duties", "Moderation"]
    for i, m in enumerate(mods):
        x = 4 + i * 9.4
        box(ax, x, 18, 8.4, 8, m, None, GRAY, size=7.2, bold=False)
    box(ax, 4, 6, 24, 8.5, "AiModule", "Naive Bayes router\n+ spam screen", GREEN, size=9)
    box(ax, 30, 6, 24, 8.5, "SLA scheduler", "@Cron hourly\noverdue check", AMBER, size=9)
    box(ax, 66, 6, 24, 8.5, "Notifications", "in-app, per user", AMBER, size=9)
    box(ax, 92, 6, 24, 8.5, "Swagger + /health", "API docs · DB status", GRAY, size=9)

    # Tier 3
    box(ax, 44, -14, 40, 12, "PostgreSQL 16",
        "23 tables · UUID keys · enums · FKs\n9 migrations · parameterised SQL via TypeORM", RED)
    ax.text(30, -8.5, "DATA TIER", fontsize=8.5, color=MUTED, fontweight="bold")
    box(ax, 4, -14, 24, 12, "ai/model/model.json", "trained offline in Python\n(scikit-learn, TF-IDF)", GREEN,
        size=9)

    arrow(ax, (98, 52), (98, 43.6), "HTTPS JSON", lo=(9, 0))
    arrow(ax, (60, 30), (60, 26.4))
    arrow(ax, (60, 17.6), (60, -1.6))
    arrow(ax, (16, -1.6), (16, 5.6), "loaded at start-up", lo=(11, 0), ls="--")
    ax.set_ylim(-17, 72)
    save(fig, "architecture.png")


def request_pipeline():
    fig, ax = canvas(13, 3.4)
    steps = [
        ("Browser", "axios + JWT", BLUE),
        ("Helmet\nCORS", "headers, origin\nallow-list", VIOLET),
        ("Throttler", "rate limit\n429", VIOLET),
        ("JwtAuthGuard", "@Public() skips\n401", VIOLET),
        ("RolesGuard", "@Roles / MembersOnly\n403", VIOLET),
        ("ValidationPipe", "DTO whitelist\n400", VIOLET),
        ("Controller →\nService", "ownership checks\n404", GRAY),
        ("TypeORM →\nPostgreSQL", "parameterised\nqueries", RED),
    ]
    w, gap = 14.2, 2.0
    for i, (t, s, c) in enumerate(steps):
        x = 1 + i * (w + gap)
        box(ax, x, 6, w, 20, t, s, c, size=8.6)
        if i:
            arrow(ax, (x - gap - 0.2, 16), (x + 0.2, 16))
    ax.set_ylim(2, 30)
    save(fig, "request-pipeline.png")


def moderation_flow():
    fig, ax = canvas(12.5, 8.4)
    box(ax, 22, 74, 76, 9, "Student / faculty / officer submits",
        "complaint · booking · past paper · review · event · maintenance · ride post", BLUE, size=10)
    box(ax, 38, 59, 44, 9, "DTO validation (400 on bad input)",
        "lengths, enums, dates in range, http(s) links only", VIOLET, size=10)
    box(ax, 38, 43, 44, 10, "AiService.autoModerate(title, body)",
        "spam keywords · links · CAPS · abuse (EN + Roman Urdu)\nads/WhatsApp lures · gibberish · repeated words",
        GREEN, size=10)
    arrow(ax, (60, 74), (60, 68.4))
    arrow(ax, (60, 59), (60, 53.4))

    box(ax, 4, 22, 40, 12, "score < 0.45  →  APPROVED",
        "goes live at once\naiReviewNote: \"Auto-approved by AI: …\"", GREEN, size=10)
    box(ax, 76, 22, 40, 12, "score ≥ 0.45  →  SPAM (held)",
        "hidden from everyone else\naiReviewNote: \"Held by AI: …\"", RED, size=10)
    arrow(ax, (50, 43), (28, 34.4), "clean", rad=0.1, lo=(-3, 2))
    arrow(ax, (70, 43), (92, 34.4), "suspicious", rad=-0.1, lo=(4, 2))

    box(ax, 4, 3, 40, 12, "Admin → \"AI approvals\" page",
        "last 7 days of auto-approved items\n\"Take down\" if the AI got it wrong", GRAY, size=10)
    box(ax, 76, 3, 40, 12, "Admin → \"Held by AI\" page",
        "\"Not spam, publish\"  or  \"Reject\"\nthe only queue an admin must check", AMBER, size=10)
    arrow(ax, (24, 22), (24, 15.4))
    arrow(ax, (96, 22), (96, 15.4))

    box(ax, 47, 4, 26, 25, "Extra rules",
        "Complaints: Naive Bayes\npicks the department;\nconfidence < 65% → manual\nrouting by admin\n\n"
        "Bookings: auto-approved\nonly if purpose is clean\nand ≤ 4 h; recurring\nseries wait for admin",
        GRAY, size=9)
    save(fig, "ai-moderation-flow.png")


def complaint_lifecycle():
    fig, ax = canvas(12, 5.2)
    pos = {
        "SUBMITTED": (0, 26), "ASSIGNED": (32, 26), "IN_PROGRESS": (64, 26), "RESOLVED": (96, 26),
        "CLOSED": (112, 2), "REJECTED": (32, 2), "REOPENED": (72, 2),
    }
    colors = {"SUBMITTED": BLUE, "ASSIGNED": BLUE, "IN_PROGRESS": AMBER, "RESOLVED": GREEN, "CLOSED": GRAY,
              "REJECTED": RED, "REOPENED": VIOLET}
    w, h = 17, 9
    for k, (x, y) in pos.items():
        box(ax, x, y, w, h, k.replace("_", " "), None, colors[k], size=9.5)

    def c(k, side):
        x, y = pos[k]
        return {"r": (x + w, y + h / 2), "l": (x, y + h / 2), "t": (x + w / 2, y + h), "b": (x + w / 2, y)}[side]

    arrow(ax, c("SUBMITTED", "r"), c("ASSIGNED", "l"), "routed", lo=(0, 2.6))
    arrow(ax, c("ASSIGNED", "r"), c("IN_PROGRESS", "l"), "started", lo=(0, 2.6))
    arrow(ax, c("IN_PROGRESS", "r"), c("RESOLVED", "l"), "resolved", lo=(0, 2.6))
    arrow(ax, (pos["IN_PROGRESS"][0] + 4, pos["IN_PROGRESS"][1] + h), (pos["ASSIGNED"][0] + 14, pos["ASSIGNED"][1] + h),
          "reassign", rad=0.45, lo=(0, 6))
    arrow(ax, c("RESOLVED", "b"), c("CLOSED", "t"), "student confirms", lo=(6, 0))
    arrow(ax, (pos["RESOLVED"][0] + 3, pos["RESOLVED"][1]), c("REOPENED", "r"), "not fixed", lo=(-2, -2))
    arrow(ax, (pos["SUBMITTED"][0] + 9, pos["SUBMITTED"][1]), c("REJECTED", "l"), "spam / invalid", rad=0.25,
          lo=(-5, -3))
    arrow(ax, (pos["ASSIGNED"][0] + 9, pos["ASSIGNED"][1]), c("REJECTED", "t"))
    arrow(ax, c("REJECTED", "r"), c("REOPENED", "l"), "appeal")
    arrow(ax, (pos["REOPENED"][0] + 9, pos["REOPENED"][1] + h), (pos["IN_PROGRESS"][0] + 6, pos["IN_PROGRESS"][1]),
          "", lo=(0, 0))
    arrow(ax, (pos["REOPENED"][0] + 3, pos["REOPENED"][1] + h), (pos["ASSIGNED"][0] + 15, pos["ASSIGNED"][1]))
    ax.text(0, 45, "Allowed moves are enforced on the server (COMPLAINT_STATUS_TRANSITIONS); every change is written "
                   "to complaint_status_history and notifies the student.", fontsize=8.5, color=MUTED)
    ax.set_xlim(-2, 131)
    ax.set_ylim(0, 48)
    save(fig, "complaint-lifecycle.png")


def data_model():
    fig, ax = canvas(12.5, 7.0)
    # Centre points; users sits in the middle and everything else hangs off it.
    ents = {
        "users": (64, 40, BLUE), "departments": (64, 70, GRAY),
        "complaints": (24, 62, AMBER), "complaint_comments": (-12, 76, GRAY), "attachments": (-12, 62, GRAY),
        "complaint_status_history": (-12, 48, GRAY),
        "past_papers": (18, 34, AMBER), "teacher_reviews": (28, 12, AMBER), "notifications": (64, 8, GRAY),
        "maintenance_requests": (100, 12, AMBER), "officer_duties": (104, 28, VIOLET),
        "bookings": (106, 62, AMBER), "facilities": (140, 62, GRAY),
        "campus_events": (140, 40, AMBER), "event_registrations": (140, 18, GRAY),
    }
    w, h = 27, 8
    links = [
        ("users", "departments", "N:1"), ("complaints", "users", "N:1"), ("complaints", "departments", "N:1"),
        ("complaint_comments", "complaints", ""), ("attachments", "complaints", ""),
        ("complaint_status_history", "complaints", ""), ("bookings", "facilities", "N:1"),
        ("bookings", "users", "N:1"), ("event_registrations", "campus_events", "N:1"),
        ("campus_events", "users", "N:1"), ("past_papers", "users", "N:1"), ("teacher_reviews", "users", "N:1"),
        ("officer_duties", "users", "N:1 (x2)"), ("maintenance_requests", "users", "N:1"),
        ("notifications", "users", "N:1"),
    ]
    for a, b, lab in links:
        (x1, y1, _), (x2, y2, _) = ents[a], ents[b]
        arrow(ax, (x1, y1), (x2, y2), lab or None, style="-", color="#b8bec8", size=7)
    for k, (x, y, col) in ents.items():
        box(ax, x - w / 2, y - h / 2, w, h, k, None, col, size=8)
    ax.text(-25, 88, "Core tables and their foreign keys (23 tables in total; all use UUID primary keys and "
                     "timestamps). Amber = user content that passes AI moderation.", fontsize=8.5, color=MUTED)
    ax.text(-25, 0, "Also: transport_requests, ride_posts, bus_routes, lost_found_items, announcements, "
                    "past_paper_comments, refresh_tokens, audit_logs.", fontsize=8.5, color=MUTED)
    ax.set_xlim(-26, 154)
    ax.set_ylim(-2, 91)
    save(fig, "data-model.png")


if __name__ == "__main__":
    architecture()
    request_pipeline()
    moderation_flow()
    complaint_lifecycle()
    data_model()
