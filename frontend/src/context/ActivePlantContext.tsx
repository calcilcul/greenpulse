import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "../hooks/useAuth";
import { notificationsService } from "../services/notifications.service";
import { plantsService } from "../services/plants.service";
import type { Plant } from "../types/api";

export interface PlantSwitchNotice {
  plantName: string;
  scientificName: string | null;
  moisturePct: number | null;
  needWater: boolean;
  photoUrl: string | null;
  nonce: number;
}

export interface ActivePlantContextValue {
  plants: Plant[];
  activePlant: Plant | null;
  unreadCount: number;
  isLoadingPlants: boolean;
  plantsError: string | null;
  switchNonce: number;
  switchNotice: PlantSwitchNotice | null;
  dismissSwitchNotice: () => void;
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
  const [switchNonce, setSwitchNonce] = useState(0);
  const [switchNotice, setSwitchNotice] = useState<PlantSwitchNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const dismissSwitchNotice = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setSwitchNotice(null);
  }, []);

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
      dismissSwitchNotice();
    }
  }, [isAuthenticated, refreshPlants, refreshNotifications, dismissSwitchNotice]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const pickPlant = useCallback(
    async (plantId: number) => {
      const targetBefore = plants.find((p) => p.id === plantId) ?? null;
      await plantsService.activate(plantId);
      const list = await plantsService.list();
      setPlants(list);
      const activated = list.find((p) => p.id === plantId) ?? targetBefore;
      if (activated) {
        const nextNonce = Date.now();
        setSwitchNonce(nextNonce);
        setSwitchNotice({
          plantName: activated.name,
          scientificName: activated.scientific_name,
          moisturePct: activated.latest_reading?.soil_moisture_pct ?? null,
          needWater: Boolean(activated.latest_reading?.need_water),
          photoUrl: activated.photo_url,
          nonce: nextNonce,
        });
        if (toastTimerRef.current !== null) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setSwitchNotice(null);
          toastTimerRef.current = null;
        }, 3200);
      }
    },
    [plants]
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
      switchNonce,
      switchNotice,
      dismissSwitchNotice,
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
      switchNonce,
      switchNotice,
      dismissSwitchNotice,
      refreshPlants,
      refreshNotifications,
      pickPlant,
    ]
  );

  return <ActivePlantContext.Provider value={value}>{children}</ActivePlantContext.Provider>;
}
