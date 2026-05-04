import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";

/* ================= API ================= */
// ✅ FIXED: Use localhost for backend
const API = process.env.REACT_APP_API || "http://localhost:5000";

/* ================= SMALL UI COMPONENTS ================= */
function Badge({ children }) {
  return (
    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-200">
      {children}
    </span>
  );
}

function Toast({ message, type }) {
  if (!message) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20 }}
      className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-medium
      ${type === "error" ? "bg-red-600 text-white" : "bg-green-600 text-white"}`}
    >
      {message}
    </motion.div>
  );
}

export default function App() {
  /* ================= STATE ================= */
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [dark, setDark] = useState(localStorage.getItem("dark") === "true");

  const [isLogin, setIsLogin] = useState(true);

  // ✅ FIX: Don't auto load username into input
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [toast, setToast] = useState({ message: "", type: "success" });

  const auth = useMemo(
    () => ({
      headers: { Authorization: token },
    }),
    [token],
  );

  /* ================= THEME ================= */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("dark", dark);
  }, [dark]);

  /* ================= TOAST HELPER ================= */
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "success" }), 2500);
  };

  /* ================= LOGOUT ================= */
  const logout = () => {
    setToken("");
    setHabits([]);
    localStorage.removeItem("token");

    // optional (remove stored username)
    localStorage.removeItem("username");

    showToast("Logged out 👋");
  };

  /* ================= HABITS ================= */
  const fetchHabits = async () => {
    try {
      const res = await axios.get(`${API}/habits`, auth);
      setHabits(res.data);
    } catch (err) {
      showToast("Session expired. Please login again.", "error");
      logout();
    }
  };

  /* ================= TOKEN VALIDATION FIX ================= */
  useEffect(() => {
    if (token) {
      fetchHabits();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* ================= AUTH ================= */
  const login = async () => {
    try {
      if (!username.trim() || !password.trim()) {
        return showToast("Username & Password required", "error");
      }

      const res = await axios.post(`${API}/login`, {
        username,
        password,
      });

      setToken(res.data.token);
      localStorage.setItem("token", res.data.token);

      setPassword("");

      showToast("Login successful 🎉");
    } catch (err) {
      showToast(err.response?.data?.message || "Login failed", "error");
    }
  };

  const register = async () => {
    try {
      if (!username.trim() || !password.trim()) {
        return showToast("Username & Password required", "error");
      }

      await axios.post(`${API}/register`, {
        username,
        password,
      });

      showToast("Account created successfully ✅");
      setIsLogin(true);

      setPassword("");
    } catch (err) {
      showToast(err.response?.data?.message || "Register failed", "error");
    }
  };

  /* ================= HABIT CRUD ================= */
  const addHabit = async () => {
    try {
      if (!name.trim()) return showToast("Habit name required", "error");

      const res = await axios.post(`${API}/habits`, { name }, auth);

      setHabits((prev) => [res.data, ...prev]);
      setName("");

      showToast("Habit added ✅");
    } catch (err) {
      showToast("Failed to add habit", "error");
    }
  };

  const toggleHabit = async (id) => {
    try {
      const res = await axios.put(`${API}/habits/${id}`, {}, auth);

      setHabits((prev) => prev.map((h) => (h._id === id ? res.data : h)));

      showToast(res.data.completed ? "Completed 🎉" : "Marked pending ⏳");
    } catch (err) {
      showToast("Toggle failed", "error");
    }
  };

  const deleteHabit = async (id) => {
    try {
      await axios.delete(`${API}/habits/${id}`, auth);

      setHabits((prev) => prev.filter((h) => h._id !== id));

      showToast("Habit deleted 🗑️");
    } catch (err) {
      showToast("Delete failed", "error");
    }
  };

  /* ================= STATS ================= */
  const totalStreak = habits.reduce((a, b) => a + (b.streak || 0), 0);
  const completedCount = habits.filter((h) => h.completed).length;

  const progress = habits.length
    ? Math.round((completedCount / habits.length) * 100)
    : 0;

  /* ================= FILTERED HABITS ================= */
  const filteredHabits = habits
    .filter((h) => h.name.toLowerCase().includes(search.toLowerCase()))
    .filter((h) => {
      if (filter === "completed") return h.completed;
      if (filter === "pending") return !h.completed;
      return true;
    });

  /* ================= LOGIN PAGE ================= */
  if (!token) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-700 to-fuchsia-700 dark:from-gray-950 dark:via-gray-900 dark:to-black px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={isLogin ? "login" : "register"}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40 }}
            transition={{ duration: 0.45 }}
            className="w-full max-w-md bg-white/95 dark:bg-gray-900/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/20"
          >
            <h1 className="text-3xl font-extrabold text-center text-gray-900 dark:text-white">
              Smart Habit Tracker
            </h1>

            <p className="text-center text-gray-600 dark:text-gray-300 mt-2 mb-8">
              {isLogin ? "Login to continue 🚀" : "Create your account ✨"}
            </p>

            <div className="space-y-4">
              <input
                autoComplete="off"
                className="w-full p-3 rounded-xl border bg-white text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />

              <input
                type="password"
                autoComplete="new-password"
                className="w-full p-3 rounded-xl border bg-white text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={isLogin ? login : register}
                className={`w-full p-3 rounded-xl font-semibold text-white shadow-lg ${
                  isLogin
                    ? "bg-indigo-600 hover:bg-indigo-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {isLogin ? "Sign In" : "Create Account"}
              </motion.button>

              <button
                onClick={() => setIsLogin(!isLogin)}
                className="w-full text-sm font-medium text-indigo-200 hover:text-white"
              >
                {isLogin
                  ? "New here? Create account"
                  : "Already have an account? Login"}
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          <Toast message={toast.message} type={toast.type} />
        </AnimatePresence>
      </div>
    );
  }

  /* ================= DASHBOARD ================= */
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white">
      {/* TOP NAVBAR */}
      <div className="sticky top-0 z-40 bg-white/70 dark:bg-gray-900/70 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              🚀 Smart Habit Tracker
            </h1>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setDark(!dark)}
              className="px-4 py-2 rounded-xl bg-gray-200 dark:bg-gray-800 hover:opacity-90 text-sm font-semibold"
            >
              {dark ? "☀ Light" : "🌙 Dark"}
            </button>

            <button
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-6xl mx-auto px-5 py-8">
        {/* STATS */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow border dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              📌 Habits
            </p>
            <p className="text-2xl font-extrabold mt-1">{habits.length}</p>
          </div>

          <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow border dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">📅 Today</p>
            <p className="text-lg font-bold mt-1">
              {new Date().toLocaleDateString()}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow border dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              🔥 Total Streak
            </p>
            <p className="text-2xl font-extrabold mt-1">{totalStreak}</p>
          </div>

          <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow border dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              📈 Progress
            </p>
            <p className="text-2xl font-extrabold mt-1">{progress}%</p>

            <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2 mt-3 overflow-hidden">
              <div
                className="h-2 bg-indigo-600 rounded-full"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* ADD HABIT + SEARCH */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="md:col-span-2 bg-white dark:bg-gray-900 p-4 rounded-2xl shadow border dark:border-gray-800 flex gap-2">
            <input
              className="flex-1 p-3 rounded-xl border bg-white text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Type your habit (ex: Workout, Study, Meditation)..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <button
              onClick={addHabit}
              className="px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              + Add
            </button>
          </div>

          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow border dark:border-gray-800">
            <input
              className="w-full p-3 rounded-xl border bg-white text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Search habits..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="flex gap-2 mt-3">
              <button
                onClick={() => setFilter("all")}
                className={`flex-1 p-2 rounded-xl text-sm font-semibold ${
                  filter === "all"
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-200 dark:bg-gray-800"
                }`}
              >
                All
              </button>

              <button
                onClick={() => setFilter("completed")}
                className={`flex-1 p-2 rounded-xl text-sm font-semibold ${
                  filter === "completed"
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 dark:bg-gray-800"
                }`}
              >
                Done
              </button>

              <button
                onClick={() => setFilter("pending")}
                className={`flex-1 p-2 rounded-xl text-sm font-semibold ${
                  filter === "pending"
                    ? "bg-yellow-500 text-white"
                    : "bg-gray-200 dark:bg-gray-800"
                }`}
              >
                Pending
              </button>
            </div>
          </div>
        </div>

        {/* HABIT LIST */}
        <div className="grid md:grid-cols-2 gap-4">
          {filteredHabits.map((h) => (
            <motion.div
              key={h._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow border dark:border-gray-800 flex justify-between items-start"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold">{h.name}</h2>

                  {h.completed ? (
                    <Badge>✅ Completed</Badge>
                  ) : (
                    <Badge>⏳ Pending</Badge>
                  )}
                </div>

                <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
                  🔥 Streak: <span className="font-bold">{h.streak}</span>
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  ⭐ Last Completed:{" "}
                  {h.lastCompleted
                    ? new Date(h.lastCompleted).toLocaleDateString()
                    : "Not yet"}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={() => toggleHabit(h._id)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold text-white ${
                    h.completed
                      ? "bg-yellow-500 hover:bg-yellow-600"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {h.completed ? "Undo" : "Complete"}
                </button>

                <button
                  onClick={() => deleteHabit(h._id)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredHabits.length === 0 && (
          <div className="text-center mt-12 text-gray-500 dark:text-gray-400">
            No habits found 😢
          </div>
        )}
      </div>

      <AnimatePresence>
        <Toast message={toast.message} type={toast.type} />
      </AnimatePresence>
    </div>
  );
}
