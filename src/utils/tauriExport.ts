interface TauriFile {
  name: string;
  base64_data: string;
}

export interface TauriExportResult {
  desktop_path: string;
  export_folder_path: string;
  file_count: number;
  file_names: string[];
  file_sizes: number[];
}

/**
 * Checks if the application is running inside a Tauri container.
 */
export function isTauriAvailable(): boolean {
  return typeof window !== "undefined" && (
    (window as any).__TAURI__ !== undefined || 
    (window as any).__TAURI_METADATA__ !== undefined
  );
}

/**
 * Invokes a Tauri command dynamically to support both Tauri v1, Tauri v2, and browser fallback.
 */
export async function invokeTauri<T>(cmd: string, args?: any): Promise<T> {
  const w = window as any;
  if (!isTauriAvailable()) {
    throw new Error("Tauri is not available in non-desktop environments.");
  }
  
  // 1. Try Tauri v2 webview global core invoke
  if (w.__TAURI__?.core?.invoke) {
    return await w.__TAURI__.core.invoke(cmd, args);
  }
  
  // 2. Try Tauri v1 webview global invoke
  if (w.__TAURI__?.invoke) {
    return await w.__TAURI__.invoke(cmd, args);
  }
  
  // 3. Fallback to dynamic imports if global is absent but bundles exist
  try {
    // Construct path dynamically to prevent Vite from analyzing/resolving it at build/dev time
    const tauriCoreModulePath = ["@", "tauri-apps", "api", "core"].join("/");
    // @ts-ignore
    const coreApi = await import(/* @vite-ignore */ tauriCoreModulePath);
    if (coreApi && coreApi.invoke) {
      return await (coreApi.invoke as any)(cmd, args);
    }
  } catch {
    // Ignore and try v1 fallback import
  }

  try {
    // Construct path dynamically to prevent Vite from analyzing/resolving it at build/dev time
    const tauriV1ModulePath = ["@", "tauri-apps", "api", "tauri"].join("/");
    // @ts-ignore
    const tauriApi = await import(/* @vite-ignore */ tauriV1ModulePath);
    if (tauriApi && tauriApi.invoke) {
      return await (tauriApi.invoke as any)(cmd, args);
    }
  } catch {
    // Ignore
  }

  throw new Error("Tauri invoke function not found. Ensure withGlobalTauri is enabled in tauri.conf.json.");
}

/**
 * Helper to write Excel files to the user's desktop within a timestamped folder
 */
export async function exportExcelFilesToDesktop(files: TauriFile[]): Promise<TauriExportResult> {
  return await invokeTauri<TauriExportResult>("export_excel_files", { files });
}

/**
 * Helper to open the written export folder directly in the native file explorer
 */
export async function openExportFolder(path: string): Promise<void> {
  return await invokeTauri<void>("open_folder", { path });
}
