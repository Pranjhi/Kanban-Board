# Tandem visual system

Mode: Operate. The board is the primary work surface; navigation, analytics and an editable detail panel surround it. The identity is two offset lavender bars, suggesting work moving together.

Light tokens: warm background #f6f6f3, white surface, text #25262b, secondary #6e7179, border #e4e4df, violet action #7161c7. Dark tokens: background #17181b, surface #212226, text #ededf1, secondary #a0a1af, border #33343c, violet action #b6a5ff. Sidebar stays graphite. All semantic values are CSS custom properties in App.css.

Typography: familiar UI sans stack, 25px page heading, 15px report heading, 12px task title, 10–11px metadata. Dense task content is deliberate; application headings carry the hierarchy without oversized dashboard counters. Compact seven-pixel card corners and five-to-six-pixel controls. Columns 280px on desktop and 265–270px on small screens; overflow belongs to the board, not the whole document. At 800px the sidebar becomes a dismissible drawer.

Violet denotes selection/actions; muted gold denotes work in progress; soft green denotes completion. Assignee initials use stable muted avatar colours, avoiding third-party profile image requests. Local metrics are labelled by their scope. Task status, priority and Lucide icons complement readable text.

Motion is confined to dialog entrances, drag feedback, progress changes and sidebar changes. prefers-reduced-motion removes CSS animation and transition. Editing controls remain keyboard accessible, dialogs contain focus and restore it on close, and the command shortcut does not create nested dialogs.

Screenshot evidence: docs/screenshots/board-light.jpg, board-dark.jpg and board-mobile.jpg. An initial tablet override did not target the intended tab; the production app was subsequently verified at an actual 820×1180 CSS viewport, with document width 820 and no page overflow. The corrected capture is docs/screenshots/board-tablet.jpg.
