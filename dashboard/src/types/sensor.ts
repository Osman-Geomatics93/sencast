export interface SensorInfo {
  name: string;
  display_name: string;
  resolution: string[];
  satellites: string[];
  compatible_processors: string[];
  compatible_adapters: string[];
}

export interface ProcessorInfo {
  name: string;
  description: string;
  compatible_sensors: string[];
  parameters: Record<string, string>;
}

export interface AdapterInfo {
  name: string;
  description: string;
}

export interface SatelliteCatalog {
  sensors: SensorInfo[];
  processors: ProcessorInfo[];
  adapters: AdapterInfo[];
}
