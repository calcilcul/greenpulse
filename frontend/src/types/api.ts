export type SensitivityPreset = "conservative" | "balanced" | "aggressive";
export type ReadingSource = "manual" | "simulator" | "wokwi_iot";
export type DecisionSource = "ml_model" | "emergency_guardrail";
export type VpdStatus = "Low" | "Optimal" | "High";

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  model_version: string | null;
  algorithm: string | null;
  database: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  bio: string | null;
  country: string | null;
  city: string | null;
  phone: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  country?: string | null;
  city?: string | null;
  phone?: string | null;
}

export interface PlantLatestSnapshot {
  id: number;
  soil_moisture_pct: number;
  temperature_c: number;
  air_humidity_pct: number;
  vpd_kpa: number;
  ml_probability: number;
  need_water: boolean;
  status_label: string;
  decision_source: DecisionSource;
  watered: boolean;
  created_at: string;
}

export interface Plant {
  id: number;
  name: string;
  scientific_name: string | null;
  planted_on: string | null;
  growth_status: string;
  description: string | null;
  notes: string | null;
  min_soil_moisture: number;
  photo_url: string | null;
  is_active: boolean;
  has_device_key: boolean;
  device_api_key_prefix: string | null;
  latest_reading: PlantLatestSnapshot | null;
  created_at: string;
  updated_at: string;
}

export interface PlantCreatePayload {
  name: string;
  scientific_name?: string | null;
  planted_on?: string | null;
  growth_status?: string;
  description?: string | null;
  notes?: string | null;
  min_soil_moisture: number;
  photo_url?: string | null;
}

export type PlantUpdatePayload = Partial<PlantCreatePayload>;

export interface DeviceKeyResponse {
  plant_id: number;
  device_api_key: string;
  prefix: string;
  note: string;
}

export interface SensorInputPayload {
  soil_moisture_pct?: number | null;
  soil_moisture_raw?: number | null;
  temperature_c: number;
  air_humidity_pct: number;
  plant_id?: number | null;
  source?: ReadingSource;
}

export interface SensorInputSnapshot {
  soil_moisture_pct: number;
  soil_moisture_raw: number;
  temperature_c: number;
  air_humidity_pct: number;
}

export interface PredictionDetail {
  need_water: boolean;
  status_label: string;
  ml_probability: number;
  decision_threshold: number;
  decision_source: DecisionSource;
  guardrail_triggered: boolean;
  guardrail_min_moisture: number | null;
}

export interface AgronomicDetail {
  vpd_kpa: number;
  vpd_status: VpdStatus;
  vpd_guidance: string;
}

export interface FeatureContribution {
  feature: string;
  impact: number;
  direction: "increases_need" | "reduces_need";
}

export interface PredictionResponse {
  plant_id: number | null;
  input: SensorInputSnapshot;
  prediction: PredictionDetail;
  agronomic: AgronomicDetail;
  feature_contributions: FeatureContribution[];
}

export interface ReadingResponse {
  id: number;
  plant_id: number;
  source: ReadingSource;
  input: SensorInputSnapshot;
  prediction: PredictionDetail;
  agronomic: AgronomicDetail;
  feature_contributions: FeatureContribution[];
  watered: boolean;
  watered_at: string | null;
  created_at: string;
}

export interface HistorySummary {
  total_readings: number;
  needs_watering_count: number;
  watered_count: number;
  avg_soil_moisture_pct: number | null;
  latest_status: string | null;
}

export interface HistoryResponse {
  plant_id: number;
  plant_name: string;
  summary: HistorySummary;
  items: ReadingResponse[];
}

export interface SettingsOut {
  dry_soil_value: number;
  wet_soil_value: number;
  decision_sensitivity: SensitivityPreset;
  default_moisture_threshold: number;
  updated_at: string;
}

export interface SettingsUpdatePayload {
  dry_soil_value: number;
  wet_soil_value: number;
  decision_sensitivity: SensitivityPreset;
  default_moisture_threshold: number;
}

export interface CalibrationPreviewPoint {
  moisture_pct: number;
  mapped_raw: number;
}

export interface LatestReadingPreview {
  plant_name: string;
  soil_moisture_pct: number;
  temperature_c: number;
  air_humidity_pct: number;
  ml_probability: number;
  decision_threshold: number;
  need_water: boolean;
  status_label: string;
  decision_source: DecisionSource;
}

export interface SettingsWithPreviewResponse {
  settings: SettingsOut;
  active_threshold: number;
  calibration_preview: CalibrationPreviewPoint[];
  latest_reading_preview: LatestReadingPreview | null;
}

export interface NotificationItem {
  id: number;
  plant_id: number | null;
  reading_id: number | null;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  unread_count: number;
  items: NotificationItem[];
}

export interface MarkAllReadResponse {
  updated_count: number;
}
