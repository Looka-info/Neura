import {
  vault,
  note,
  board,
  card,
  id,
  openDoc,
} from "../../../packages/core/model";
const entries = [
  [
    "Artificial Intelligence",
    "How can a machine perceive, reason and act? Map the field from learned representations to systems that use tools.",
    "AI",
    "Overview",
  ],
  [
    "Machine Learning",
    "Learn patterns from examples instead of hand-written rules. Hold out a test set before tuning.",
    "Learning",
    "Models",
  ],
  [
    "Deep Learning",
    "Stack layers to turn raw signals into useful features. Early filters find edges, later layers recognize objects.",
    "Neural nets",
  ],
  [
    "Computer Vision",
    "Turn pixels into meaning. Compare object detection, segmentation and image captioning.",
    "Vision",
    "Images",
  ],
  [
    "Large Language Models",
    "Predict the next token from context. Attention connects distant words and lets a prompt steer the output.",
    "Language",
    "LLMs",
  ],
  [
    "Retrieval-Augmented Generation",
    "Retrieve evidence before drafting an answer. Check each claim against the original passage.",
    "RAG",
    "Search",
  ],
  [
    "AI Agents",
    "A loop of observation, planning and action. Give tools narrow permissions and explicit stop conditions.",
    "Agents",
    "Tools",
  ],
  [
    "Knowledge Graphs",
    "Represent ideas as entities and typed relationships. Follow a path to see why two concepts belong together.",
    "Graphs",
    "Data",
  ],
  [
    "Personal Goals",
    "Make learning visible. Publish one research note every Friday and finish a small project each month.",
    "Goals",
  ],
  [
    "Daily Planning",
    "- [ ] Review calendar\n- [ ] Block 90 minutes for writing\n- [ ] Clear the capture inbox",
    "Today",
  ],
  [
    "Projects",
    "Prototype a reading companion. Measure whether readers can retrace a claim to a source.",
    "Active",
  ],
  [
    "Habits",
    "After morning coffee, write one paragraph. Track days started, not pages finished.",
    "Routine",
  ],
  [
    "Learning",
    "Alternate between reading, recalling from memory and explaining to a peer.",
    "Study",
  ],
  [
    "Ideas",
    "A trail of questions that grows alongside a book. What would a map of a chapter look like?",
    "Explore",
  ],
  [
    "Reading List",
    "- Thinking in Systems\n- The Design of Everyday Things\n- A Pattern Language",
    "Books",
  ],
  [
    "Weekly Review",
    "- [ ] What changed?\n- [ ] What can I drop?\n- [ ] Pick one experiment",
    "Reflect",
  ],
  [
    "Startup Ideas",
    "A local research desk for small teams. Start with a workflow people already repeat every week.",
    "Strategy",
  ],
  [
    "Problem",
    "Researchers save dozens of tabs but lose the reasoning behind a decision once the tabs close.",
    "Discovery",
  ],
  [
    "Solution",
    "Capture the paragraph, its source and a one-line interpretation together.",
    "Hypothesis",
  ],
  [
    "Target Customers",
    "Interview independent analysts who write recurring market reports for clients.",
    "Audience",
  ],
  [
    "Product Features",
    "- [ ] Source capture\n- [ ] Evidence trails\n- [ ] Markdown handoff",
    "Scope",
  ],
  [
    "Technology",
    "Local documents, a disposable search index and an optional language model.",
    "Stack",
  ],
  [
    "Roadmap",
    "Week 1 · Shadow analysts\n\nWeek 2 · Test capture flow\n\nWeek 3 · Revisit old decisions",
    "Milestones",
  ],
  [
    "Revenue Ideas",
    "Compare paid team administration with a one-time personal license. Test willingness to pay first.",
    "Business",
  ],
  [
    "Research Questions",
    "Where does verification take the longest? Which sources must remain offline?",
    "Research",
  ],
  [
    "Software Architecture",
    "Keep domain operations independent of persistence. Test adapters against the same contract.",
    "Engineering",
  ],
  [
    "Python",
    "Use a generator to stream one passage at a time through an indexing pipeline.",
    "Code",
  ],
  [
    "React",
    "Model a document as one source of truth. Multiple views can derive their own selection state.",
    "Code",
  ],
  [
    "TypeScript",
    "Discriminated unions make unsupported command variants visible to the compiler.",
    "Code",
  ],
  [
    "Product Design",
    "Observe a user recovering a lost reference. Count steps and note where confidence drops.",
    "Design",
  ],
];
export function demo() {
  const v = vault("The Second Brain");
  v.notes = entries.map(([title, body, ...tags], i) =>
    note(
      title,
      body +
        "\n\n" +
        tags.map((t) => "#" + t.replaceAll(" ", "-")).join(" ") +
        "\n\nSee [[" +
        entries[i === 29 ? 0 : i % 8 === 7 ? i - 7 : i + 1][0] +
        "]]",
      i < 8
        ? "AI Research"
        : i < 16
          ? "Personal"
          : i < 25
            ? "Startup"
            : "Engineering",
      i + 1,
    ),
  );
  v.notes[0].favorite = true;
  v.boards = [
    "AI Research Lab",
    "Personal Operating System",
    "Startup Planning",
  ].map((title, k) => {
    const b = board(title),
      start = k * 8;
    b.favorite = true;
    b.cards = [
      [409, 104],
      [0, 0],
      [0, 272],
      [0, 544],
      [834, 0],
      [834, 272],
      [834, 544],
      [424, 552],
    ].map(([x, y], j) => ({
      ...card(v.notes[start + j].id, x, y),
      width: j ? 320 : 350,
      height: j ? 208 : 334,
    }));
    b.edges = b.cards.slice(1).map((c, j) => ({
      id: id(),
      source: b.cards[0].id,
      target: c.id,
      sourceHandle: j < 3 ? "left" : j < 6 ? "right" : "bottom",
      targetHandle: j < 3 ? "right" : j < 6 ? "left" : "top",
      label: (k === 0
        ? [
            "learns",
            "layers",
            "sees",
            "writes",
            "retrieves",
            "acts",
            "connects",
          ]
        : [
            "guides",
            "drives",
            "shapes",
            "needs",
            "informs",
            "plans",
            "reviews",
          ])[j],
      color: v.notes[start + j + 1].color,
    }));
    return b;
  });
  openDoc(v, v.boards[0].id);
  return v;
}
