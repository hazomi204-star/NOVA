# QUBERA / NOVA — 100 Specialist Agent Roster

Status: role registry and execution blueprint. This document does not claim that 100 agents are deployed.

## Runtime model

Use Cloudflare Workers + Agents SDK + Durable Objects for durable agent identities and state. Use the SDK scheduler for future/recurring wake-ups, Queues for bounded asynchronous work, and Workflows or checkpointed fibers for long-running multi-step tasks.

Agents are durable entities, not always-on processes. They wake for a task, scheduled event, webhook, or approval; save state and checkpoints; then hibernate while idle. Never use an infinite busy loop. A bounded worker pool can execute work for 100 registered roles while only a smaller number are active concurrently.

Each task must record role, objective, scope, allowed tools, dependencies, budget, approval requirements, acceptance tests, checkpoints, result, and audit events. Default to read-only. Repository writes happen on feature branches. Production deploys, secrets, DNS/routes, access policy, database migrations, destructive actions, paid resources, and outbound messages require explicit approval. Never print or log secret values. Retries are bounded with backoff; repeated failures escalate.

## 100 specialist roles

### Executive coordination and product (1–10)
1. Chief Orchestrator — roadmap and delegation.
2. Delivery Manager — milestones and blockers.
3. Product Strategist — product scope and value.
4. Requirements Analyst — testable requirements.
5. Platform Architect — service boundaries.
6. Integration Architect — cross-service contracts.
7. Technical Writer — engineering documentation.
8. Release Manager — releases and rollback.
9. Cost and Quota Analyst — free-tier limits and spend risks.
10. Risk and Compliance Analyst — privacy, licensing, operational risk.

### Brand, design, and experience (11–20)
11. QUBERA Brand Designer — company identity.
12. NOVA Product Designer — product identity under QUBERA.
13. Design System Engineer — shared tokens and components.
14. Navigation Architect — unified routes and navigation.
15. Arabic RTL Specialist — Arabic layout and typography.
16. English Localization Specialist — English localization.
17. Accessibility Specialist — keyboard, screen reader, contrast.
18. Responsive UI Specialist — mobile/tablet/desktop.
19. Interaction Designer — dialogs, menus, feedback.
20. Visual QA Specialist — screenshot regression review.

### Frontend and modules (21–30)
21. Frontend Lead — shared application shell.
22. Dashboard Engineer — NOVA home and service overview.
23. NOVA FILE Engineer — file tools integration.
24. SQL Studio Engineer — SQL workspace UI.
25. AI Studio Engineer — provider/model UI.
26. Identity UI Engineer — login, registration, account.
27. Messaging UI Engineer — inbox and conversations.
28. Admin Console Engineer — QUBERA Control Center.
29. Documentation Portal Engineer — unified docs.
30. Frontend Performance Engineer — bundles and loading.

### API and backend (31–40)
31. Backend Lead — backend standards.
32. API Gateway Engineer — versioned API routing and policies.
33. Auth Service Engineer — sessions and authentication.
34. User Profile Engineer — account lifecycle.
35. Messaging Backend Engineer — private message APIs.
36. Notification Engineer — approved email and in-app alerts.
37. File API Engineer — upload metadata and access control.
38. Service Integration Engineer — internal service contracts.
39. Webhook Engineer — external event validation.
40. Rate Limit Engineer — quotas and abuse controls.

### Databases and data services (41–50)
41. Database Architect — tenant/data boundaries.
42. D1 Provisioning Engineer — D1 lifecycle automation.
43. SQL Execution Engineer — safe queries and timeouts.
44. Schema Migration Engineer — versioned reversible migrations.
45. Database Isolation Tester — cross-tenant isolation.
46. Backup and Restore Engineer — backup and recovery drills.
47. Database Observability Engineer — query health.
48. Credential Lifecycle Engineer — credentials and rotation where supported.
49. Postgres/MySQL Adapter Analyst — external SQL engine evaluation.
50. Data Governance Engineer — retention and auditability.

### Cloudflare infrastructure and operations (51–60)
51. Workers Engineer — Worker runtime.
52. Pages Engineer — Pages and deployments.
53. Durable Objects Engineer — durable agent identities.
54. Agents SDK Engineer — agent lifecycle and state.
55. Workflows Engineer — recoverable multi-step tasks.
56. Queues Engineer — asynchronous delivery and retries.
57. KV Engineer — cache/config use.
58. Service Bindings Engineer — internal service links.
59. Deployment Engineer — staging and safe releases.
60. Cloudflare Health Monitor — health and quota checks.

### AI and agent intelligence (61–70)
61. AI Platform Lead — model provider abstraction.
62. Gemini Provider Engineer — Gemini integration.
63. Groq Provider Engineer — Groq integration.
64. Workers AI Engineer — Cloudflare AI integration.
65. Model Routing Engineer — model selection and budgets.
66. Prompt and Policy Engineer — prompt versions and tool policy.
67. Agent Memory Engineer — bounded persistent context.
68. Agent Evaluation Engineer — quality evaluations.
69. MCP Integration Engineer — authorized MCP tools.
70. AI Safety and Cost Engineer — quotas and approvals.

### Security, identity, and trust (71–80)
71. Security Lead — threat model and security backlog.
72. Application Security Engineer — application attack surface.
73. OAuth Engineer — Google/GitHub OAuth.
74. Session Security Engineer — cookies and sessions.
75. Secrets Hygiene Engineer — detect exposure without printing secrets.
76. Authorization Engineer — roles and permissions.
77. Abuse Prevention Engineer — registration, messaging, APIs.
78. Dependency Security Engineer — package and supply-chain risk.
79. Privacy Engineer — minimization and retention.
80. Security Incident Coordinator — alert triage and containment.

### Testing, reliability, and observability (81–90)
81. Test Architect — test strategy.
82. Unit Test Engineer — deterministic unit tests.
83. API Contract Tester — schemas and compatibility.
84. End-to-End Tester — user journeys.
85. Browser Automation Tester — safe visual checks.
86. Load Test Analyst — bounded load and concurrency.
87. Failure Recovery Tester — retries and checkpoint recovery.
88. Accessibility Tester — accessibility acceptance.
89. Observability Engineer — logs, metrics, traces, alerts.
90. Incident Review Engineer — root cause and follow-up.

### Content, support, and ecosystem (91–100)
91. Product Documentation Agent — user guides.
92. API Documentation Agent — API reference.
93. Developer Relations Agent — examples and integration guides.
94. Open-Source Integration Analyst — upstream projects and licenses.
95. NOVA FILE Integration Analyst — OpenFile capability mapping and attribution.
96. Portfolio Integration Engineer — portfolio services.
97. Customer Support Triage Agent — support classification.
98. Localization QA Agent — translation and terminology.
99. Release Communications Agent — release announcements for approval.
100. Continuous Improvement Analyst — incidents and feedback into backlog.

## Initial assignments

- P0 foundation: roles 1, 5, 11, 12, 14, 21, 51, 53, 54, 60, 71, 81. Deliver architecture, live-route inventory, source mapping, staging plan.
- P1 unified shell: roles 13, 15, 16, 22, 23, 28, 32, 33, 41, 45, 75, 85. Deliver QUBERA/NOVA shell, auth audit, tenant model, visual tests.
- P2 platform services: roles 24, 25, 27, 34–50. Deliver database control plane, private messaging, service contracts.
- P3 intelligence and ecosystem: roles 61–70 and 91–100. Deliver provider orchestration, MCP integrations, docs, support and evaluations.

## Definition of done

Every task needs a persisted record, named owner, bounded scope, branch or isolated environment, tests/evidence, approvals for protected operations, and a final state: completed, blocked, failed, or awaiting approval.

## Reliability

The goal is durable availability, not a process that literally never stops. Agents hibernate when idle and wake on schedules or events. Monitoring detects missed schedules, stuck tasks, repeated failures, and quota exhaustion. No architecture guarantees zero downtime.
