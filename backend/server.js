const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

/* ================= MIDDLEWARE ================= */
app.use(express.json());
app.use(cors({ origin: "*" }));

/* ================= DB CONNECTION ================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.log("❌ DB Error:", err.message);
    process.exit(1);
  });

/* ================= MODELS ================= */

// USER MODEL
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);

// HABIT MODEL (UPDATED WITH DATE)
const habitSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },

    name: { type: String, required: true },

    completed: { type: Boolean, default: false },

    streak: { type: Number, default: 0 },

    lastCompleted: { type: Date, default: null },

    createdAt: { type: Date, default: Date.now }, // ✅ NEW
  },
  { timestamps: true },
);

const Habit = mongoose.model("Habit", habitSchema);

/* ================= AUTH MIDDLEWARE ================= */
const auth = (req, res, next) => {
  try {
    const token = req.headers.authorization;

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

/* ================= AUTH ROUTES ================= */

// REGISTER
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username & password required" });
    }

    const exists = await User.findOne({ username });
    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      username,
      password: hashed,
    });

    res.status(201).json({
      message: "Account created successfully",
      userId: user._id,
    });
  } catch (err) {
    res.status(500).json({
      message: "Register failed",
      error: err.message,
    });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(400).json({ message: "Wrong password" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "1d" },
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({
      message: "Login failed",
      error: err.message,
    });
  }
});

/* ================= HABIT ROUTES ================= */

// GET HABITS
app.get("/habits", auth, async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id }).sort({
      createdAt: -1,
    });

    res.json(habits);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADD HABIT
app.post("/habits", auth, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Habit name required" });
    }

    const habit = await Habit.create({
      userId: req.user.id,
      name,
      createdAt: new Date(), // ✅ NEW
    });

    res.json(habit);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// TOGGLE HABIT + STREAK + LAST COMPLETED DATE
app.put("/habits/:id", auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);

    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    if (habit.userId !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const today = new Date().toDateString();
    const last = habit.lastCompleted
      ? new Date(habit.lastCompleted).toDateString()
      : null;

    habit.completed = !habit.completed;

    if (habit.completed) {
      if (last !== today) {
        habit.streak += 1;
      }
      habit.lastCompleted = new Date(); // ✅ NEW
    }

    await habit.save();

    res.json(habit);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE HABIT
app.delete("/habits/:id", auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);

    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    if (habit.userId !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }

    await Habit.findByIdAndDelete(req.params.id);

    res.json({ message: "Habit deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ================= START SERVER ================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
