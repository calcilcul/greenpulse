import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";
import { notificationsService } from "../services/notifications.service";
import { plantsService } from "../services/plants.service";
import type { Plant } from "../types/api";

export interface ActivePlantContextValue {
  plants: Plant[];
  activePlant: Plant | null;
  unreadCount: number;
  isLoadingPlants: boolean;
  plantsError: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  refreshPlants: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  pickPlant: (plantId: number) => Promise<void>;
}

export const ActivePlantContext = createContext<ActivePlantContextValue | null>(null);

export function ActivePlantProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [plants, setPlants] = useState<Plant[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingPlants, setIsLoadingPlants] = useState(false);
  const [plantsError, setPlantsError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const refreshPlants = useCallback(async () => {
    if (!isAuthenticated) {
      setPlants([]);
      return;
    }
    setIsLoadingPlants(true);
    setPlantsError(null);
    try {
      const list = await plantsService.list();
      setPlants(list);
    } catch (err) {
      setPlantsError(err instanceof Error ? err.message : "Failed to load plants.");
    } finally {
      setIsLoadingPlants(false);
    }
  }, [isAuthenticated]);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await notificationsService.list({ limit: 1 });
      setUnreadCount(data.unread_count);
    } catch {
      // Keep previous unread badge silently
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshPlants();
      void refreshNotifications();
    } else {
      setPlants([]);
      setUnreadCount(0);
      setPlantsError(null);
      setSearchQuery("");
    }
  }, [isAuthenticated, refreshPlants, refreshNotifications]);

  const pickPlant = useCallback(
    async (plantId: number) => {
      await plantsService.activate(plantId);
      await refreshPlants();
    },
    [refreshPlants]
  );

  const activePlant = useMemo(() => {
    if (plants.length === 0) return null;
    return plants.find((p) => p.is_active) ?? plants[0];
  }, [plants]);

  const value = useMemo<ActivePlantContextValue>(
    () => ({
      plants,
      activePlant,
      unreadCount,
      isLoadingPlants,
      plantsError,
      searchQuery,
      setSearchQuery,
      refreshPlants,
      refreshNotifications,
      pickPlant,
    }),
    [
      plants,
      activePlant,
      unreadCount,
      isLoadingPlants,
      plantsError,
      searchQuery,
      refreshPlants,
      refreshNotifications,
      pickPlant,
    ]
  );

  return <ActivePlantContext.Provider value={value}>{children}</ActivePlantContext.Provider>;
}
