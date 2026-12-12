import { useEffect, useState } from "react";
import FavoritesContext from "./FavoritesContext";

export function FavoritesProvider({ children }) {

  const [favorites, setFavorites] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("favorites"));
      if (!Array.isArray(stored)) return [];

      const seen = new Set();
      return stored.filter((recipe) => {
        if (!Number.isSafeInteger(recipe?.id) || recipe.id <= 0 ||
            typeof recipe.title !== "string" || !recipe.title.trim() ||
            (recipe.image != null && typeof recipe.image !== "string") ||
            seen.has(recipe.id)) return false;
        seen.add(recipe.id);
        return true;
      }).map(({ id, title, image }) => ({ id, title, image }));
    } catch {
      return [];
    }
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("favorites", JSON.stringify(favorites));
    } catch {
      // Favorites remain available in memory if storage is unavailable.
    }
  }, [favorites]);

  // Add / Remove recipe
  const toggleFavorite = (recipe) => {
    setFavorites(prev => {
      const exists = prev.some(item => item.id === recipe.id);

      return exists
        ? prev.filter(item => item.id !== recipe.id)
        : [...prev, recipe];
    });
  };

  const isFavorite = (id) => {
    return favorites.some(item => item.id === id);
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        toggleFavorite,
        isFavorite
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
