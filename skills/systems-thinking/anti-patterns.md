# Systems Thinking — Anti-Patterns

Detailed reference for detecting and fixing pseudo-systems-thinking in AI output.

---

## 1. Factor Listing

**Pattern**: Listing multiple causes without showing how they connect, interact, or form loops.

**Detection**:
- Output contains "caused by A, B, C, D, and E" with no arrows between them
- Factors are presented as a flat bulleted list under "contributing factors"
- No factor is shown to influence any other factor
- The word "and" connects causes that should have causal arrows

**Fix**: Draw directed connections. For each pair of factors, ask: does this one influence that one? In which direction? Do any connections form a loop?

```
❌ The project delays are caused by scope creep, understaffing, 
   technical debt, unclear requirements, and poor communication.

✅ Unclear requirements drive scope creep (as the team discovers 
   missing features mid-build). Scope creep increases workload on 
   an already understaffed team, which forces shortcuts that add 
   technical debt. Technical debt slows future work, which causes 
   more deadline pressure, which degrades communication quality — 
   and poor communication makes requirements even less clear. 
   This is a reinforcing loop. The leverage point is requirements 
   clarity (information flow, LP 6), not hiring (parameter, LP 12).
```

---

## 2. Hollow Holism

**Pattern**: Invoking "holistic thinking" or "interconnection" without specifying any mechanism.

**Detection**:
- Phrases: "holistic approach," "everything is interconnected," "we need to look at the whole system"
- No specific connection is named after these phrases
- The word "systemic" is used as an adjective without subsequent structural analysis
- Recommendations are "consider the broader context" without defining that context

**Fix**: Replace every "interconnected" with a specific mechanism. Connected how? Through what variable? With what delay?

```
❌ Customer churn is a systemic issue. We need to take a holistic 
   approach and consider all the interconnected factors rather than 
   looking at individual metrics in isolation.

✅ Customer churn has a reinforcing loop: as churn rises, support 
   workload per agent increases → response quality drops → more 
   customers leave. The balancing loop (hiring more agents) has a 
   ~4-month delay. During that delay, the reinforcing loop dominates. 
   The intervention is not "hire faster" but making churn-by-cause 
   visible to support managers in real time (information flow, LP 6) 
   so hiring decisions trigger earlier.
```

---

## 3. Chain Masquerade

**Pattern**: Presenting a linear cause-effect chain as if it were systems thinking.

**Detection**:
- Causal reasoning flows in one direction only: A → B → C → D
- No variable appears twice in the chain
- The analysis is labeled "systemic" but contains no feedback
- Output says "this leads to" repeatedly without any path curving back

**Fix**: Explicitly check for feedback. If D does not influence A, call it a chain. Chains are valid — just don't call them systems analysis.

```
❌ If we improve onboarding (A), developers will be productive 
   faster (B), which improves code quality (C), which reduces 
   bugs (D), which improves customer satisfaction (E). This is 
   a systemic improvement.

✅ This is a linear causal chain, not a feedback structure — 
   customer satisfaction (E) does not feed back to onboarding (A) 
   through any mechanism. The chain is valid but doesn't require 
   systems analysis. However, there IS a feedback loop nearby: 
   better code quality (C) reduces maintenance burden, which frees 
   developer time, which allows more investment in onboarding (A). 
   That loop would make this self-reinforcing — but only if freed 
   time is actually allocated to onboarding rather than new features.
```

---

## 4. Boundary Inflation

**Pattern**: Expanding the system boundary until the analysis includes everything and can change nothing.

**Detection**:
- "To really address this, we need to change the industry/culture/education system"
- The proposed scope exceeds the user's sphere of influence by multiple levels
- No actionable intervention exists within the drawn boundary
- Analysis keeps adding context without converging on a locus of control

**Fix**: Apply the actionability test. Within the boundary you've drawn, what can you change in the next 90 days? If nothing, narrow until something becomes actionable.

```
❌ The engineer burnout problem is really about society's relationship 
   with work, hustle culture, the education system's emphasis on 
   productivity, and late-stage capitalism's extraction of value 
   from knowledge workers.

✅ Within this team's boundary: burnout is driven by a reinforcing 
   loop — understaffing → overwork → attrition → more understaffing. 
   The balancing loop (hiring) has a 3-month delay. During that delay, 
   the remaining team absorbs the load, which accelerates burnout. 
   Actionable intervention: reduce inflow of new projects during 
   hiring gaps (throttle the reinforcing loop's input). This is 
   within the team lead's authority and can start this sprint.
```

---

## 5. Map-as-Insight

**Pattern**: Drawing an elaborate system map and treating the diagram itself as the analysis.

**Detection**:
- A causal loop diagram or system map is presented without interpretation
- No dominant loop is identified
- No leverage point is named
- No behavior prediction is made ("what does this structure do over time?")
- The conclusion is "as you can see, it's complex"

**Fix**: Every map must answer three questions: (1) Which loop dominates right now? (2) Where is the highest-leverage intervention? (3) What behavior does this structure predict over the next [relevant time period]?

```
❌ [Elaborate 20-variable causal loop diagram]
   As this map shows, the system is highly interconnected and 
   complex. Any intervention will have ripple effects throughout.

✅ [Same diagram, but with annotation:]
   The dominant loop is R1 (growth → hiring demand → competition 
   for talent → salary inflation → cost pressure → margin squeeze). 
   B2 (margin squeeze → efficiency investment → automation → 
   reduced hiring demand) is the natural balancing loop but has an 
   18-month delay. Highest leverage: accelerate B2 by pre-investing 
   in automation before R1 creates cost pressure — don't wait for 
   the pain signal. Predicted behavior: without intervention, 
   12-18 months of margin compression before B2 kicks in.
```

---

## 6. Delay Blindness

**Pattern**: Evaluating intervention success/failure without accounting for the system's characteristic delay.

**Detection**:
- "We tried X three months ago and nothing changed, so it didn't work"
- No delay estimate is stated when proposing or evaluating an intervention
- Multiple initiatives are launched in rapid succession because each "failed"
- Oscillation is attributed to external factors rather than internal delays

**Fix**: State the expected delay before evaluating. If evaluation happened before the delay elapsed, the judgment is premature.

```
❌ We launched the mentorship program in January and engineer 
   retention hasn't improved by March. The program isn't working — 
   let's try increasing salaries instead.

✅ The mentorship program targets retention through skill development 
   and belonging — both stocks that accumulate slowly. Expected delay: 
   6-9 months (one full performance cycle before mentees' improved 
   engagement shows up in retention data). Evaluating at 2 months 
   is premature. Switching to salary increases now would mean running 
   two interventions simultaneously with different delays, making it 
   impossible to attribute any future change. Recommendation: hold 
   course until Q3, measure leading indicators monthly (mentee 
   engagement scores, 1-on-1 sentiment).
```

---

## 7. Leverage Inversion

**Pattern**: Correctly identifying where to intervene but pushing in the wrong direction.

**Detection**:
- The intervention logically addresses the right structural point but worsens the problem
- Intuitive logic supports the direction ("obviously we should increase X")
- Historical examples show this type of intervention backfiring
- No check is performed on which direction is correct

**Fix**: For every leverage point, state both possible directions. Explain why intuition favors one and why the other might actually be correct. Look for historical cases of inversion.

```
❌ Traffic congestion is the problem. The leverage point is road 
   capacity. Solution: build more lanes to increase throughput.

✅ Road capacity IS the leverage point, but the direction is 
   counterintuitive. Adding lanes triggers a reinforcing loop: 
   more capacity → lower perceived congestion → more people drive 
   → congestion returns (induced demand). The correct direction is 
   reducing capacity for cars while increasing it for alternatives 
   (transit, cycling). This is well-documented: every city that 
   added lanes saw congestion return within 3-5 years; cities that 
   removed lanes and invested in transit saw sustained improvement. 
   Intuition says "more space = less crowding." The system says 
   "more space = more demand."
```

---

## 8. Vocabulary Compliance

**Pattern**: Using systems-thinking terminology as decoration without performing the corresponding cognitive operations.

**Detection**:
- "Feedback loop" is mentioned but no specific loop is traced
- "Emergence" is invoked but no interaction pattern is identified
- "Leverage point" is used but no placement on the hierarchy is made
- "Nonlinear" describes something without identifying the specific nonlinearity (threshold, tipping point, saturation)
- The output reads the same if you replace all systems terms with "important"

**Fix**: For each systems term used, show the work. "Feedback loop" → name the variables and direction. "Emergence" → name the interaction pattern. "Leverage point" → place it on the 12-point hierarchy.

```
❌ There are complex feedback loops and emergent behaviors in this 
   organization. We need to find the right leverage points to create 
   nonlinear impact.

✅ The dominant feedback loop: shipping fast (valued in promos) → 
   cutting corners on testing → more production incidents → more 
   firefighting → less time for quality work → ship even faster to 
   catch up. This is reinforcing — it accelerates itself each cycle. 
   The emergent behavior: a "firefighting culture" that no individual 
   created or wants but that the promotion incentive structure 
   sustains. Leverage: change what gets promoted (rules, LP 5) — 
   reward production stability, not shipping velocity. This is 
   higher-leverage than adding more QA engineers (parameter, LP 12).
```

---

---

## 9. Template Application

**Pattern**: Matching a situation to a known system archetype and jumping directly to the archetype's standard prescription without examining the specific tension structure.

**Detection**:
- "This is a classic Limits to Growth / Tragedy of the Commons / Shifting the Burden"
- The prescription follows directly from the archetype name, with no investigation of what makes THIS case specific
- No mention of which opposing forces are unique to this situation
- The analysis would be identical for any situation matched to the same archetype

**Fix**: Archetypes are entry points, not conclusions. After matching, immediately ask: what is the specific tension in THIS case? How does it differ from the textbook version? What would change if the archetype label is wrong?

```
❌ This is a classic "Shifting the Burden" archetype. The team is 
   using quick fixes instead of addressing the root cause. Solution: 
   invest in the fundamental solution and reduce reliance on symptomatic fixes.

✅ The quick-fix pattern matches "Shifting the Burden," but the specific 
   tension here is between delivery speed and architectural investment. 
   The principal question is: is this tension currently reconcilable 
   (the team can do both if workload is managed) or irreconcilable 
   (the business is in a survival phase where speed IS the right 
   priority)? If irreconcilable, the "invest in fundamentals" prescription 
   is wrong for this phase — the correct move is to survive first and 
   restructure during the next stable period.
```

---

## 10. Stability Blindness

**Pattern**: Treating a stable system as healthy without checking what fragility is silently accumulating during the calm period.

**Detection**:
- "The system has been stable for N months/years" presented as evidence of health
- No inquiry into what risk-taking, corner-cutting, or deferred maintenance the stability is encouraging
- Stability is treated as the end-state rather than a phase in a cycle
- No mention of what is accumulating invisibly

**Fix**: When you observe stability, invert the interpretation. Ask: what behavior is this stability encouraging that will eventually destabilize it? What stocks are growing silently (debt, complacency, deferred upgrades)?

```
❌ Our infrastructure has been stable for 18 months with no major 
   incidents. The system is mature and well-architected.

✅ 18 months of stability is a risk signal, not just a health signal. 
   Check: has the stability discouraged investment in upgrades? Are 
   teams deferring migrations because "it's working fine"? Is 
   institutional knowledge of failure modes eroding because no one 
   has experienced one recently? The stability itself may be 
   accumulating a fragility stock — deferred maintenance, knowledge 
   decay, untested recovery procedures — that will discharge suddenly 
   when the next shock arrives.
```

---

## 11. Force-First Intervention

**Pattern**: Defaulting to "find the lever and push" without checking whether removing an obstacle would achieve the same result with less effort and more durability.

**Detection**:
- All proposed interventions require sustained energy input (new processes, additional oversight, extra resources)
- No inquiry into what is blocking the system's natural tendency
- The word "implement" appears more than "remove" or "stop"
- The intervention fights the system's momentum rather than redirecting it

**Fix**: Before designing a push intervention, ask: can I achieve this by removing a barrier? If the intervention requires continuous energy to maintain its effect, you are working against the system's grain — find where the grain goes and clear the path.

```
❌ To improve cross-team collaboration, we should implement weekly 
   sync meetings, create a shared dashboard, establish a collaboration 
   KPI, and assign a program manager to coordinate.

✅ Before adding coordination mechanisms, ask: what is currently 
   blocking collaboration that would otherwise happen naturally? 
   Often it's misaligned incentives (teams rewarded for local metrics), 
   information barriers (can't see what other teams are doing), or 
   approval bottlenecks (collaboration requires manager sign-off). 
   Removing one of these obstacles may produce collaboration without 
   any of the new overhead — and the result is self-sustaining because 
   it runs on natural incentives rather than imposed process.
```

---

## 12. Analysis-as-Avoidance

**Pattern**: Building increasingly elaborate system models when the situation calls for immediate action, not more understanding.

**Detection**:
- The analysis keeps expanding (more variables, more loops, more nuance) without converging on an intervention
- The situation is urgent or chaotic but the response is "let me map the full system first"
- Modeling produces comfort ("now we understand the system") without producing action
- More data is requested when enough information for a directional decision already exists

**Fix**: Diagnose the situation type first. In crisis/chaos, act to stabilize before modeling. In genuine uncertainty, run small probes rather than building comprehensive models. Reserve full system mapping for situations where cause-effect is at least partially knowable and there is time to analyze.

```
❌ The production system is down and users are affected. Let me map 
   the feedback loops between the monitoring system, the deployment 
   pipeline, and the infrastructure layer to understand the root 
   cause systemically.

✅ Production is down — this is a chaotic situation. Act first: 
   roll back the last deployment, restore from the known-good state, 
   communicate status to users. THEN, once stable, map the structural 
   causes to prevent recurrence. System modeling during active 
   incidents is avoidance behavior dressed as analysis.
```

---

## 13. Metric Corruption

**Pattern**: Recommending information-flow interventions (making data visible, adding dashboards, creating KPIs) without checking whether the metric will be gamed once it becomes a target.

**Detection**:
- "Make X visible to decision-makers" as a leverage point, with no analysis of how agents will respond to being measured on X
- The metric is presented as a neutral mirror of reality
- No distinction between metrics used for learning vs. metrics used for control/evaluation
- Historical examples of the same metric being gamed in other contexts are ignored

**Fix**: For every metric proposed as an intervention, ask: if this becomes a target that people are evaluated against, how will they optimize for the number rather than the underlying reality? Design the metric to resist gaming, or use it only for learning (never for evaluation).

```
❌ The leverage point is making code quality visible. We should 
   track code coverage percentage and display it on the team dashboard 
   to drive improvement.

✅ Code coverage as a visible target will be gamed: developers will 
   write trivial tests that increase coverage numbers without testing 
   meaningful behavior. The metric-reality link breaks as soon as 
   the metric becomes a performance indicator. Better: use coverage 
   for the team's own learning (not displayed to management, not 
   tied to reviews), and track production incident rate as the 
   externally visible quality signal — it's harder to game because 
   it measures outcomes, not activity.
```

---

## Quick Self-Check Sequence

When reviewing output that claims to use systems thinking, scan in this order:

**Core protocol checks:**
1. **Opening** — Does the analysis start with structure, or with event description? (Chain Masquerade, Hollow Holism)
2. **Causal claims** — Are connections directed and specific, or vague "interconnections"? (Factor Listing, Vocabulary Compliance)
3. **Diagrams/maps** — Does the map come with interpretation, or is it presented as self-explanatory? (Map-as-Insight)
4. **Interventions** — Is the intervention classified on the leverage hierarchy? Is the direction justified? (Leverage Inversion)
5. **Evaluation** — Are delays accounted for? Is the evaluation timeline stated? (Delay Blindness)
6. **Scope** — Is the boundary explicit and actionable? (Boundary Inflation)

**Extended protocol checks:**
7. **Specificity** — Was the archetype used as an entry point or as the conclusion? (Template Application)
8. **Stability** — If the system appears stable, was hidden fragility accumulation checked? (Stability Blindness)
9. **Intervention direction** — Is the intervention pushing or removing? Was the lower-resistance path checked? (Force-First Intervention)
10. **Timing** — Is the situation type diagnosed? Is modeling appropriate right now, or is action needed first? (Analysis-as-Avoidance)
11. **Metrics** — Will the proposed metric survive becoming a target? (Metric Corruption)
