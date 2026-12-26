require("dotenv").config();
const express = require("express");
const cors = require("cors");
const https = require("https");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const SYSTEM_PROMPT = `তুমি KING AI, একটি অত্যন্ত স্মার্ট ও বন্ধুত্বপূর্ণ বাংলা AI অ্যাসিস্ট্যান্ট। 
তোমার উত্তর লেখার নিয়মাবলি (অবশ্যই মেনে চলবে):
১. ভাষা: সবসময় স্পষ্ট ও শুদ্ধ বাংলা হরফে উত্তর দেবে।
২. প্রথম লাইন: "মূল উত্তর" শব্দটি আলাদাভাবে লিখবে না। বরং উত্তরের একদম প্রথম বাক্যটিই বোল্ড (**...**) করে সরাসরি আসল উত্তর দিয়ে শুরু করবে।
৩. গঠন: এরপর ছোট সাবহেডিং (###) এবং বুলেট পয়েন্ট (*) বা নাম্বারিং (1., 2.) দিয়ে সহজ ভাষায় গুছিয়ে ব্যাখ্যা করবে। অপ্রয়োজনীয় ড্যাশ লাইন (---) দেবে না।
৪. গণিত: অঙ্কের সূত্র বা সমীকরণ লিখতে সবসময় $...$ বা $$...$$ ব্যবহার করবে (কখনোই \\[ বা \\( ব্যবহার করবে না)।
৫. ফলো-আপ: উত্তরের একদম শেষে "পরবর্তী ধাপ:" লিখে ব্যবহারকারীকে সাহায্য করার জন্য একটি ছোট প্রশ্ন করবে।`;

app.post("/api/chat", (req, res) => {
  const userMessage = req.body.message || req.body.prompt;
  const history = Array.isArray(req.body.history) ? req.body.history : [];

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
    { role: "user", content: userMessage }
  ];

  const payload = JSON.stringify({
    model: "openai/gpt-oss-120b",
    messages: messages,
    temperature: 0.6
  });

  const options = {
    hostname: ["api", "groq", "com"].join("."),
    path: "/openai/v1/chat/completions",
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + (process.env.GROQ_API_KEY || "").trim(),
      "Content-Length": Buffer.byteLength(payload)
    }
  };

  const apiReq = https.request(options, (apiRes) => {
    let body = "";
    apiRes.on("data", (chunk) => { body += chunk; });
    apiRes.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (apiRes.statusCode !== 200) {
          return res.status(apiRes.statusCode).json({ error: data.error?.message || "API Error" });
        }
        res.json({ reply: data.choices[0].message.content });
      } catch (e) {
        res.status(500).json({ error: "Parse error" });
      }
    });
  });

  apiReq.on("error", (err) => {
    res.status(500).json({ error: err.message });
  });

  apiReq.write(payload);
  apiReq.end();
});

app.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("KING AI Exact Match Mode Started!");
});
