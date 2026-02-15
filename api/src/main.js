require("dotenv").config({ override: true, path: ".env", debug: false });
const express = require("express");
const cors = require("cors");
const { Queue, Worker } = require("bullmq");
const { Resend } = require("resend");

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: "*",
  }),
);

const resend = new Resend(process.env.RESEND_API_KEY);
const verifyQueue = new Queue("verify", {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
});

const verifyWorker = new Worker(
  "verify",
  (job) => {
    const email = job.data.email;
    resend.emails.send({
      from: "Acme <onboarding@resend.dev>",
      to: [email],
      subject: "hello world",
      html: "<p>it works!</p>",
    });
    return "done";
  },
  {
    connection: {
      host: process.env.REDIS_HOST,
      port: process.env.REDIS_PORT,
    },
  },
);

app.post("/send-email", async (req, res) => {
  const { email } = req.body;
  await verifyQueue.add("verify", { email });
  return res.json({ success: true });
});

app.get("/", (req, res) => {
  res.send("It'srunning");
});

const port = process.env.PORT;
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
