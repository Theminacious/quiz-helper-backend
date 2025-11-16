require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");

const app = express();
app.use(cors());
app.use(express.json());

const client = new Groq({ apiKey: process.env.GROQ_KEY });
const PORT = process.env.PORT || 5050;

app.get("/", (req, res) => {
  res.send("✅ Groq Quiz Backend is running");
});

app.post("/ask-ai", async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        error: "❌ items must be a non-empty array",
      });
    }

    const letters = ["A", "B", "C", "D", "E", "F"];

    // =========================
    // 🧠 STRICT MCQ PROMPT
    // =========================
    const prompt =
`
You are an expert quiz solver.

For EACH question below, reply ONLY with the correct option LETTER (A, B, C, D...).

⚠ ABSOLUTELY NO:
- Explanation
- Full sentences
- Repeating options
- Extra words

✔ Only output letters, one per line.

========================
QUESTIONS:
${items
  .map((q, idx) => {
    return `
${idx + 1}. ${q.question}
${q.options.map((opt, i) => `${letters[i]}) ${opt}`).join("\n")}
    `.trim();
  })
  .join("\n\n")}
`;
    // =========================

    console.log("🔍 SENT TO AI:\n", prompt);

    // ❗ NEW WORKING MODEL — THE OLD ONE WAS DECOMMISSIONED
    const completion = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
    });

    const raw = completion.choices[0].message.content || "";
    console.log("🤖 RAW RESPONSE:", raw);

    // Extract letters
    const answers = raw
      .split("\n")
      .map((line) => line.trim()[0])
      .filter((c) => /[A-F]/.test(c));

    console.log("🎯 CLEAN ANSWERS:", answers);

    return res.json({ answers });
  } catch (err) {
    console.error("🔥 BACKEND ERROR:", err);
    return res.status(500).json({
      error: "AI error",
      details: err.message,
      answers: [],
    });
  }
});

// =========================
app.listen(PORT, () => {
  console.log(`🚀 Groq Quiz Backend running at http://localhost:${PORT}`);
});
// =========================
