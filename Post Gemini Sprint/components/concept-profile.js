// Browser-local Transparent Concept Learning Profile (Milestone 5).
// Separates observed practice/tutor signals from student self-reported confidence.
(() => {
  "use strict";
  const { React } = CScope;
  const h = React.createElement;
  const { useCallback, useEffect, useState } = CScope.React;
  const {
    ArrowRight, BookOpen, Check, ChevronDown, Layers3, RotateCcw
  } = CScope.icons;

  const PROFILE_STORAGE_KEY = "cscope-learning-profile";

  const CORE_TOPICS = [
    "Pointers",
    "Strings",
    "Arrays",
    "Structures",
    "Heap",
    "Functions"
  ];

  const CONFIDENCE_OPTIONS = [
    { value: "not_set", label: "Not set" },
    { value: "needs_practice", label: "Needs practice" },
    { value: "getting_there", label: "Getting there" },
    { value: "comfortable", label: "Comfortable" }
  ];

  const VALID_CONFIDENCE = new Set(CONFIDENCE_OPTIONS.map((o) => o.value));

  const TOPIC_EXAMPLE_IDS = {
    Pointers: "pointers",
    Strings: "strings",
    Arrays: "arrays",
    Structures: "structures",
    Heap: "heap",
    Functions: "functions"
  };

  function emptyTopicEntry() {
    return {
      confidence: "not_set",
      practiceAttempts: 0,
      practiceCorrect: 0,
      predictions: 0,
      hints: 0
    };
  }

  function createEmptyProfile() {
    const topics = {};
    for (const t of CORE_TOPICS) {
      topics[t] = emptyTopicEntry();
    }
    return {
      version: 1,
      collapsed: false,
      updatedAt: null,
      topics
    };
  }

  function toNonNegInt(val) {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.min(9999, Math.floor(n)) : 0;
  }

  function normaliseProfile(raw) {
    const base = createEmptyProfile();
    if (!raw || typeof raw !== "object") return base;
    base.collapsed = Boolean(raw.collapsed);
    base.updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : null;
    const rawTopics = raw.topics && typeof raw.topics === "object" ? raw.topics : {};
    for (const t of CORE_TOPICS) {
      const src = rawTopics[t];
      if (!src || typeof src !== "object") continue;
      base.topics[t] = {
        confidence: VALID_CONFIDENCE.has(src.confidence) ? src.confidence : "not_set",
        practiceAttempts: toNonNegInt(src.practiceAttempts),
        practiceCorrect: toNonNegInt(src.practiceCorrect),
        predictions: toNonNegInt(src.predictions),
        hints: toNonNegInt(src.hints)
      };
    }
    return base;
  }

  function loadStoredProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return createEmptyProfile();
      return normaliseProfile(JSON.parse(raw));
    } catch {
      return createEmptyProfile();
    }
  }

  function saveStoredProfile(profile) {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota/private-mode storage errors cleanly.
    }
  }

  // Deterministically map active C code to one of the 6 core topics when not using a built-in example.
  function inferProgramTopic(code, explicitTopic = null) {
    if (explicitTopic && CORE_TOPICS.includes(explicitTopic)) return explicitTopic;
    const src = String(code || "");
    if (!src.trim()) return null;
    if (/\b(?:malloc|calloc|free)\s*\(/.test(src)) return "Heap";
    if (/\bstruct\s+\w+|->/.test(src)) return "Structures";
    if (/\bchar\s+\w+\s*\[|\bstrlen\s*\(|"%s"/.test(src)) return "Strings";
    if (/\b(?:int|size_t)\s+\w+\s*\[/.test(src)) return "Arrays";
    const fnMatches = [...src.matchAll(/\b(?:int|char|void|size_t)\s+\**\s*([A-Za-z_]\w*)\s*\(/g)]
      .map((m) => m[1])
      .filter((name) => name !== "main");
    if (fnMatches.length > 0) return "Functions";
    if (/\*\s*[A-Za-z_]\w*|&\s*[A-Za-z_]\w*|\b(?:int|char|void|size_t)\s*\*/.test(src)) {
      return "Pointers";
    }
    return null;
  }

  // Build a concise, strictly factual learner-context note for CScope AI handoffs (never fabricates mastery).
  function buildLearnerProfileSummary(profile, answers = {}, questions = []) {
    if (!profile?.topics) return "";
    const needsPractice = [];
    const gettingThere = [];
    const comfortable = [];
    for (const t of CORE_TOPICS) {
      const conf = profile.topics[t]?.confidence;
      if (conf === "needs_practice") needsPractice.push(t);
      else if (conf === "getting_there") gettingThere.push(t);
      else if (conf === "comfortable") comfortable.push(t);
    }

    const missedTopics = [];
    questions.forEach((q, idx) => {
      if (answers[idx] !== undefined && answers[idx] !== q.answer && CORE_TOPICS.includes(q.topic)) {
        if (!missedTopics.includes(q.topic)) missedTopics.push(q.topic);
      }
    });

    const parts = [];
    if (needsPractice.length) parts.push(`self-marked Needs practice: ${needsPractice.join(", ")}`);
    if (gettingThere.length) parts.push(`self-marked Getting there: ${gettingThere.join(", ")}`);
    if (comfortable.length) parts.push(`self-marked Comfortable: ${comfortable.join(", ")}`);
    if (missedTopics.length) parts.push(`currently missed Practice question(s) in: ${missedTopics.join(", ")}`);

    return parts.length ? parts.join("; ") : "";
  }

  function buildTopicPracticePrompt(topic, profile, answers = {}, questions = []) {
    const summary = buildLearnerProfileSummary(profile, answers, questions);
    const base = `Help me practise ${topic} in C step by step using a small CScope-compatible example or prediction question.`;
    if (!summary) return base;
    return `${base}\n\n(My study profile context — ${summary}. Please tailor your explanation and pacing accordingly.)`;
  }

  function useLearningProfile() {
    const [profile, setProfile] = useState(() => loadStoredProfile());

    // Re-sync on mount in case storage became ready after initial parse.
    useEffect(() => {
      setProfile(loadStoredProfile());
    }, []);

    const updateProfile = useCallback((updater) => {
      setProfile((prev) => {
        const next = normaliseProfile(typeof updater === "function" ? updater(prev) : updater);
        saveStoredProfile(next);
        return next;
      });
    }, []);

    const setTopicConfidence = useCallback((topic, confidence) => {
      if (!CORE_TOPICS.includes(topic) || !VALID_CONFIDENCE.has(confidence)) return;
      updateProfile((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        topics: {
          ...prev.topics,
          [topic]: {
            ...prev.topics[topic],
            confidence
          }
        }
      }));
    }, [updateProfile]);

    const recordPracticeAttempt = useCallback((topic, isCorrect) => {
      if (!CORE_TOPICS.includes(topic)) return;
      updateProfile((prev) => {
        const cur = prev.topics[topic] || emptyTopicEntry();
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          topics: {
            ...prev.topics,
            [topic]: {
              ...cur,
              practiceAttempts: cur.practiceAttempts + 1,
              practiceCorrect: cur.practiceCorrect + (isCorrect ? 1 : 0)
            }
          }
        };
      });
    }, [updateProfile]);

    const recordTutorInteraction = useCallback((topic, kind) => {
      if (!topic || !CORE_TOPICS.includes(topic)) return;
      if (kind !== "prediction" && kind !== "hint") return;
      updateProfile((prev) => {
        const cur = prev.topics[topic] || emptyTopicEntry();
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          topics: {
            ...prev.topics,
            [topic]: {
              ...cur,
              predictions: cur.predictions + (kind === "prediction" ? 1 : 0),
              hints: cur.hints + (kind === "hint" ? 1 : 0)
            }
          }
        };
      });
    }, [updateProfile]);

    const toggleProfileCollapsed = useCallback(() => {
      updateProfile((prev) => ({
        ...prev,
        collapsed: !prev.collapsed
      }));
    }, [updateProfile]);

    const resetLearningProfile = useCallback(() => {
      const fresh = createEmptyProfile();
      try {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      } catch {
      }
      setProfile(fresh);
    }, []);

    return {
      profile,
      setTopicConfidence,
      recordPracticeAttempt,
      recordTutorInteraction,
      toggleProfileCollapsed,
      resetLearningProfile
    };
  }

  function ConceptProfileCard({
    profile,
    answers,
    questions,
    examples,
    onSetConfidence,
    onToggleCollapsed,
    onResetProfile,
    onOpenExample,
    onPracticeWithAi
  }) {
    const { CScopeLogoIcon } = CScope;
    const topicsData = profile?.topics || {};

    let needsPracticeCount = 0;
    let comfortableCount = 0;
    let totalObservedEvents = 0;

    for (const t of CORE_TOPICS) {
      const entry = topicsData[t] || emptyTopicEntry();
      if (entry.confidence === "needs_practice") needsPracticeCount++;
      if (entry.confidence === "comfortable") comfortableCount++;
      totalObservedEvents += entry.practiceAttempts + entry.predictions + entry.hints;
    }

    const activeAnsweredCount = Object.keys(answers || {}).length;
    const hasAnyProfileData = Boolean(
      profile?.updatedAt ||
      totalObservedEvents > 0 ||
      CORE_TOPICS.some((t) => (topicsData[t]?.confidence || "not_set") !== "not_set")
    );

    return h("section", {
      className: `concept-profile-card ${profile?.collapsed ? "is-collapsed" : ""}`,
      "aria-label": "Concept Mastery and Study Profile"
    },
      h("div", { className: "concept-profile-header" },
        h("div", { className: "concept-profile-title-group" },
          h("span", { className: "concept-profile-icon" }, h(Layers3, { size: 18 })),
          h("div", null,
            h("div", { className: "concept-profile-heading-row" },
              h("h2", null, "Concept Mastery & Study Profile"),
              h("span", { className: "concept-local-badge" }, "BROWSER-LOCAL · TRANSPARENT")
            ),
            h("p", null,
              "Observed practice & tutor activity stays strictly separate from your self-reported confidence — no guessed scores."
            )
          )
        ),
        h("div", { className: "concept-profile-controls" },
          h("div", { className: "concept-summary-pills" },
            needsPracticeCount > 0 && h("span", { className: "concept-summary-pill is-warn" },
              `${needsPracticeCount} needs practice`
            ),
            comfortableCount > 0 && h("span", { className: "concept-summary-pill is-good" },
              `${comfortableCount} comfortable`
            ),
            totalObservedEvents === 0 && activeAnsweredCount === 0 && needsPracticeCount === 0 && comfortableCount === 0 &&
              h("span", { className: "concept-summary-pill" }, "6 core C topics")
          ),
          h("button", {
            type: "button",
            className: "button quiet concept-reset-btn",
            onClick: onResetProfile,
            title: hasAnyProfileData
              ? "Clear all observed counts and self-reported confidence in localStorage"
              : "Learning profile is already at its clean default state"
          },
            h(RotateCcw, { size: 13 }),
            "Reset learning profile"
          ),
          h("button", {
            type: "button",
            className: `concept-collapse-btn ${!profile?.collapsed ? "is-open" : ""}`,
            onClick: onToggleCollapsed,
            "aria-expanded": !profile?.collapsed,
            "aria-label": profile?.collapsed ? "Expand Concept Mastery and Study Profile" : "Collapse Concept Mastery and Study Profile"
          },
            h("span", null, profile?.collapsed ? "Inspect topics" : "Compact"),
            h(ChevronDown, { size: 15 })
          )
        )
      ),

      !profile?.collapsed && h("div", { className: "concept-profile-body" },
        h("div", { className: "concept-legend-bar" },
          h("span", null,
            h("strong", null, "Observed evidence:"),
            " factual quiz attempts/accuracy + Workspace Guided Learning (Predict & Hint)."
          ),
          h("span", null,
            h("strong", null, "Self-reported:"),
            " your own confidence override — CScope AI uses weak topics to tailor practice."
          )
        ),
        h("div", { className: "concept-topics-grid" },
          CORE_TOPICS.map((topic) => {
            const entry = topicsData[topic] || emptyTopicEntry();
            const matchingQuestions = [];
            questions.forEach((q, idx) => {
              if (q.topic === topic) matchingQuestions.push({ q, idx });
            });

            let currentCorrect = 0;
            let currentMissed = 0;
            for (const { q, idx } of matchingQuestions) {
              if (answers[idx] !== undefined) {
                if (answers[idx] === q.answer) currentCorrect++;
                else currentMissed++;
              }
            }

            const matchedExample = examples.find((e) => e.id === TOPIC_EXAMPLE_IDS[topic]) ||
              examples.find((e) => e.topic === topic);

            const confClass = `conf-${entry.confidence.replace(/_/g, "-")}`;
            const needsFocus = entry.confidence === "needs_practice" || currentMissed > 0;

            return h("article", {
              key: topic,
              className: `concept-topic-card ${confClass} ${needsFocus ? "needs-focus" : ""}`
            },
              h("div", { className: "concept-topic-top" },
                h("h3", null, topic),
                h("div", { className: "concept-topic-flags" },
                  currentMissed > 0 && h("span", { className: "concept-flag is-missed" },
                    `${currentMissed} missed`
                  ),
                  entry.confidence === "needs_practice" && h("span", { className: "concept-flag is-focus" },
                    "Needs practice"
                  ),
                  entry.confidence === "comfortable" && currentMissed === 0 && h("span", { className: "concept-flag is-ok" },
                    h(Check, { size: 11 }),
                    "Comfortable"
                  )
                )
              ),

              h("div", { className: "concept-evidence-section" },
                h("span", { className: "concept-section-kicker" }, "OBSERVED EVIDENCE"),
                h("div", { className: "concept-evidence-rows" },
                  h("div", { className: "concept-evidence-row" },
                    h("span", { className: "concept-ev-label" }, "Practice quiz"),
                    h("span", { className: "concept-ev-val" },
                      matchingQuestions.length > 0
                        ? entry.practiceAttempts > 0
                          ? `${currentCorrect}/${matchingQuestions.length} solved · ${entry.practiceCorrect}/${entry.practiceAttempts} ${entry.practiceAttempts === 1 ? "try" : "tries"}`
                          : currentCorrect > 0 || currentMissed > 0
                            ? `${currentCorrect}/${matchingQuestions.length} solved`
                            : `0/${matchingQuestions.length} solved · not tried yet`
                        : "No static card · use example or AI"
                    )
                  ),
                  h("div", { className: "concept-evidence-row" },
                    h("span", { className: "concept-ev-label" }, "Guided tutor"),
                    h("span", { className: "concept-ev-val" },
                      entry.predictions > 0 || entry.hints > 0
                        ? `${entry.predictions} predict${entry.predictions === 1 ? "" : "s"} · ${entry.hints} hint${entry.hints === 1 ? "" : "s"}`
                        : "0 predicts · 0 hints"
                    )
                  )
                )
              ),

              h("div", { className: "concept-confidence-section" },
                h("label", {
                  className: "concept-section-kicker",
                  htmlFor: `conf-select-${topic.toLowerCase()}`
                }, "SELF-REPORTED CONFIDENCE"),
                h("select", {
                  id: `conf-select-${topic.toLowerCase()}`,
                  className: `concept-confidence-select ${confClass}`,
                  value: entry.confidence,
                  onChange: (e) => onSetConfidence(topic, e.target.value)
                },
                  CONFIDENCE_OPTIONS.map((opt) => h("option", {
                    key: opt.value,
                    value: opt.value
                  }, opt.label))
                )
              ),

              h("div", { className: "concept-topic-actions" },
                matchedExample && h("button", {
                  type: "button",
                  className: "concept-action-btn is-example",
                  onClick: () => onOpenExample(matchedExample),
                  title: `Open ${matchedExample.title} (${matchedExample.file}) in Workspace`
                },
                  h(BookOpen, { size: 12 }),
                  h("span", null, matchedExample.file)
                ),
                h("button", {
                  type: "button",
                  className: `concept-action-btn is-ai ${needsFocus ? "is-emphasized" : ""}`,
                  onClick: () => onPracticeWithAi(topic),
                  title: `Open CScope AI to practise ${topic} step by step`
                },
                  typeof CScopeLogoIcon === "function" ? h(CScopeLogoIcon, { size: 13 }) : null,
                  h("span", null, "Practise with AI"),
                  h(ArrowRight, { size: 12 })
                )
              )
            );
          })
        )
      )
    );
  }

  Object.assign(CScope, {
    PROFILE_STORAGE_KEY,
    CORE_TOPICS,
    CONFIDENCE_OPTIONS,
    inferProgramTopic,
    buildLearnerProfileSummary,
    buildTopicPracticePrompt,
    useLearningProfile,
    ConceptProfileCard
  });
})();
