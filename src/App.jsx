import { useState } from "react";
import { verifyDemoPassword } from "./services/api.jsx";
import { HashRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import RecipeDetails from "./pages/RecipeDetails.jsx";
import Favorites from "./pages/Favorites.jsx";
import Chat from "./pages/Chat.jsx";

function App() {
  const [unlocked, setUnlocked] = useState(import.meta.env.VITE_DEMO_PROTECTED !== "true");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const unlock = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await verifyDemoPassword(password);
      setPassword("");
      setUnlocked(true);
    } catch (err) {
      setError(err.response?.status === 401
        ? "Incorrect password."
        : err.response?.status === 429
          ? "Too many attempts. Please wait a minute."
          : "Service unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!unlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <form onSubmit={unlock} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow">
          <h1 className="text-xl font-bold text-green-700">Plant-Based Recipe Assistant</h1>
          <p className="text-sm text-gray-600">Enter the demo password. The first connection may take a minute.</p>
          <label htmlFor="demo-password" className="block text-sm">Demo password</label>
          <input id="demo-password" type="password" value={password}
            onChange={(event) => setPassword(event.target.value)} required disabled={loading}
            className="w-full rounded-lg border p-2" />
          <button type="submit" disabled={loading || !password}
            className="w-full rounded-lg bg-green-700 p-2 text-white disabled:bg-gray-400">
            {loading ? "Connecting..." : "Enter"}
          </button>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </form>
      </main>
    );
  }

  return (
    <HashRouter>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipe/:id" element={<RecipeDetails />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/chat" element={<Chat />} />
        </Routes>
      </div>
    </HashRouter>
  );
}

export default App;
