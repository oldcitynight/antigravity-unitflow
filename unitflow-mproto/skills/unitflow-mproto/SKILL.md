---
name: unitflow-mproto
description: Drive isolated, evidence-verified multi-role UnitFlow M-Proto software engineering workflows through the unitflow-mproto MCP server. Use when solving complex or long-horizon coding tasks that benefit from bwrap-confined sandbox execution, explicit planning/review, monotonic lease fencing, independent blind-first auditing, crash recovery, and certified export back to the repository.
---

# UnitFlow M-Proto Workflow Skill

This skill orchestrates the `unitflow-mproto` MCP server inside Antigravity CLI (`agy`). Every workflow isolates repository mutations inside an OS-confined sandbox (`bwrap-emptyroot-netns` on Linux), binds test evidence to exact SHA-256 candidate digests, enforces independent auditing, and only writes back to the real repository through controller-only `unitflow_export`.

> **Performance & Sandbox Tips**:
> - When inspecting lazy MCP tool schemas for `unitflow-mproto_uf`, batch `read_file` calls in parallel in a single turn instead of sequentially.
> - During long tasks (>10 minutes in a single role), call `unitflow_renew` proactively before lease TTL expiry.
> - Inside `bwrap-emptyroot-netns`, `/tmp` is writable while `/workspace` is read-only for `result_check` and `unitflow_probe`; for Python repos, pass `-o cache_dir=/tmp/pytest_cache` with `pytest` so cache writes never hit read-only `/workspace`.

## 1. Choose the Engine Mode

| Mode | When to Use | Role Chain |
| :--- | :--- | :--- |
| **`core-unified`** (`engineMode: "core-unified"`) | Complex, multi-file, or long-horizon tasks needing full `UnitFlowCore` supervision, explicit plan review, routing, and durable crash recovery | `preplanning` -> `reviewer` -> `unit_router` -> `executor` -> `result_check` -> `COMPLETE` |
| **`adapter-standalone` + `sparse`** (`engineMode: "adapter-standalone"`, `activationMode: "sparse"`) | Focused bugfixes where requirements are clear and you want immediate execution + independent blind-first audit | `executor` -> `result_check` -> `COMPLETE` |

## 2. Standard Execution Playbook

### Step A: Start (or Recover) the Workflow

Call `unitflow_start`:
```json
{
  "workflowId": "wf_task_001",
  "sourceRepoDir": "/abs/path/to/repo",
  "objective": "Concise statement of the complete task objective",
  "immutableRequirements": [
    { "reqId": "req_1", "text": "Exact verifiable requirement #1" }
  ],
  "engineMode": "core-unified",
  "defaultLeaseTtlMs": 900000
}
```
- For long tasks (1–3 hours), pass `defaultLeaseTtlMs: 900000` (15 minutes) and call `unitflow_renew` before it expires.
- To recover an interrupted run, call `unitflow_start` with the **exact same `workflowId` and `sourceRepoDir`**; the server reloads SQLite state (`recovered: true`) and returns current `nextOffers`.
- If the repository has large read-only dependencies (e.g. `node_modules` or `.venv`), pass `roMountDeps: ["node_modules"]` or `roMountDeps: [".venv"]` to avoid copying them while mounting them read-only inside `/workspace`.

### Step B: Poll & Claim Roles (`unitflow_next` -> `unitflow_claim`)

Inspect `nextOffers` from `unitflow_start` / `unitflow_role_submit` (or call `unitflow_next`). Claim each role with a distinct `entityId` per role (e.g., `agy_planner`, `agy_reviewer`, `agy_router`, `agy_executor`, `agy_auditor`):
```json
{
  "workflowId": "wf_task_001",
  "handoffId": "<from nextOffers>",
  "entityId": "agy_executor",
  "ttlMs": 900000
}
```
Save `lease.leaseId` and `lease.generation`. Pass BOTH to every sandbox tool and `unitflow_role_submit`.

### Step C: Role Deliverable Schemas (`unitflow_role_submit`)

Every submission needs a unique `submissionId` (reusing the same `submissionId` with identical payload is safely idempotent). If `unitflow_role_submit` returns `DELIVERABLE_VALIDATION_FAILED`, your lease stays active — fix the reported field(s) and resubmit with a new `submissionId`.

1. **`preplanning` (`core-unified`)** — MUST satisfy `proposalSchema` AND `planningReport.verification.version === 1`:
   ```json
   {
     "planningReport": {
       "understanding": "Summary of root cause and requirements",
       "assumptions": ["Verified facts or explicit scope boundaries"],
       "design": "Concrete file-by-file change design",
       "acceptanceStrategy": "Exact repository test commands to prove every requirement",
       "verification": {
         "version": 1,
         "requirements": [
           {
             "id": "req_1",
             "origin": "USER",
             "statement": "Exact verifiable requirement #1",
             "source": "Original user task",
             "verification": "Exact test command",
             "required": true
           }
         ],
         "deliveryRequired": false
       }
     },
     "taskGraph": {
       "title": "Short task title",
       "ruleVersion": 1,
       "hierarchy": { "version": 2, "maxGroupDepth": 3 },
       "nodes": [{ "key": "root", "kind": "leaf", "label": "Implement and verify fix" }],
       "edges": []
     },
     "contextGraph": {
       "nodes": [{ "key": "fact_1", "content": "Key verified codebase fact", "parents": [] }],
       "bindings": [{
         "task": "root",
         "instruction": "Detailed implementation and verification instructions",
         "baseline": {
           "conditions": ["Isolated UnitFlow MCP sandbox"],
           "objective": "Task objective",
           "executionCriteria": ["Edit target files cleanly"],
           "acceptanceCriteria": ["Exact repo tests exit 0"],
           "facts": ["fact_1"]
         },
         "contexts": ["fact_1"],
         "inheritReports": [],
         "tools": ["unitflow_read", "unitflow_grep", "unitflow_glob", "unitflow_edit", "unitflow_write", "unitflow_bash", "unitflow_probe"],
         "completion": { "kind": "report" }
       }]
     }
   }
   ```

2. **`reviewer` (`core-unified`)**:
   ```json
   { "verdict": "APPROVE", "reason": "Why the plan covers every requirement and verification step" }
   ```
   (`verdict`: `"APPROVE" | "REJECT"` for root blueprint audit in `core-unified` mode, non-empty `reason` required.)

3. **`unit_router` (`core-unified`)**:
   ```json
   { "action": "EXECUTE", "reason": "Why this unit is cohesive and ready to execute directly (or PLAN to decompose)" }
   ```
   (`action`: `"EXECUTE" | "PLAN"`, non-empty `reason` required.)

4. **`executor` / `result_work`**:
   - Perform all code inspection (`unitflow_read`, `unitflow_grep`, `unitflow_glob`), edits (`unitflow_edit`, `unitflow_write`, `unitflow_apply_patch`), and verification (`unitflow_bash`, `unitflow_probe`) inside the sandbox.
   - **CRITICAL**: Always run the repository's real test command via `unitflow_bash` AFTER your final edit so the server records a fresh passing receipt bound to the final `candidateDigest`!
   - In **`core-unified`** mode, submit a full `executionReport` citing the exact `callId` and an observed output line (`quote`) from your final `unitflow_bash` run:
     ```json
     {
       "outcome": "PASS",
       "summary": "Concise summary of code changes and verified tests",
       "artifacts": [],
       "executionReport": {
         "workHistory": ["Edited target files and ran repository test suite"],
         "results": [{ "criterion": "Exact acceptance criterion", "result": "<observed test line>", "artifactRefs": [], "testIds": ["t1"] }],
         "directories": [],
         "tests": [{ "id": "t1", "criterion": "Exact acceptance criterion", "status": "PASS", "expected": "0 failures", "observed": "<observed test line>", "callId": "<real callId>", "quote": "<exact quote from stdout>" }],
         "limitations": [],
         "verification": [{ "requirementId": "req_1", "status": "VERIFIED", "method": "REAL_INTERFACE", "target": "<test file/target>", "environment": "mcp-unitflow-bwrap-sandbox", "testIds": ["t1"], "limits": [], "conclusion": "Verified with real repository tests." }]
       }
     }
     ```
   - In **`adapter-standalone` (`sparse`)** mode, submit compact `criteriaClaims` referencing the real `callId`s:
     ```json
     {
       "outcome": "PASS",
       "summary": "Concise summary of code changes and verified tests",
       "criteriaClaims": [{ "criterion": "req_1 verified", "result": "pass", "requirementId": "req_1", "status": "VERIFIED", "testCallIds": ["<real callId>"] }]
     }
     ```

5. **`result_check` (Independent Blind-First Auditor)**:
   - Claim with a **different `entityId`** (or delegate to a fresh subagent using the `unitflow-auditor` prompt) so `entityTier` verifies independence.
   - Call `unitflow_workspace_diff` and run independent verification via `unitflow_probe` (runs on an immutable snapshot copy, cannot mutate the live workspace).
   - Submit `{ "verdict": "ACCEPT", "reason": "...", "issues": [] }` or `{ "verdict": "RETURN", "reason": "...", "issues": [{ "path": "/submission/summary", "item": "...", "reason": "...", "expected": "...", "observed": "...", "correction": "WORK" }] }` in **`core-unified`** mode (when rework budget is exhausted, `RETURN(WORK)` commits honestly as `FAILED`; `"FAIL"` is only valid in `sparse`/`adapter-standalone` mode).
   - On `RETURN`, only report concrete defects tied to Layer-1 requirements or broken behavior (style-only preferences are rejected by MP-15).

### Step D: Certified Controlled Export (`unitflow_export`)

Only after `unitflow_status` shows `phase: "COMPLETE"` and `terminalGate.canDeliver === true`:
```json
{ "workflowId": "wf_task_001", "callerRole": "controller" }
```
Then optionally run a final verification check on the exported repository and summarize the verified diff, test counts, and candidate digest to the user.

### Step E: Optional Safe Sandbox Cleanup (`unitflow_cleanup`)

To reclaim disk space after terminal completion (controller/admin only; strictly refuses active/non-terminal workflows and keeps `control/protocol.sqlite` by default when `retainAuditTrail: true`):
```json
{ "workflowId": "wf_task_001", "callerRole": "controller", "retainAuditTrail": true }
```
Or prune old terminal sandboxes automatically via `{ "callerRole": "controller", "pruneExpired": true, "retainAuditTrail": true }`.
