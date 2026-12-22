// Prevents additional console window on Windows in release, do not remove!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use std::fs;
use std::path::PathBuf;
use chrono::Local;
use base64::{Engine as _, engine::general_purpose};

#[derive(serde::Deserialize)]
struct ExcelFile {
    name: String,
    base64_data: String,
}

#[derive(serde::Serialize)]
struct ExportStats {
    desktop_path: String,
    export_folder_path: String,
    file_count: usize,
    file_names: Vec<String>,
    file_sizes: Vec<u64>,
}

#[tauri::command]
fn export_excel_files(app: tauri::AppHandle, files: Vec<ExcelFile>) -> Result<ExportStats, String> {
    // 1. Get desktop path using app.path().desktop_dir()
    let desktop_dir = app.path().desktop_dir()
        .map_err(|e| format!("Failed to resolve desktop directory: {}", e))?;
    
    // 2. Create directory folder name with timestamp
    let timestamp = Local::now().format("%Y_%m_%d_%H%M%S").to_string();
    let folder_name = format!("الباحث_الفوري_تصدير_{}", timestamp);
    let export_dir = desktop_dir.join(&folder_name);
    
    // Create the directory
    fs::create_dir_all(&export_dir)
        .map_err(|e| format!("Failed to create export directory: {}", e))?;
    
    let mut file_names = Vec::new();
    let mut file_sizes = Vec::new();
    
    for file in files {
        // Ensure filename ends with .xlsx
        let mut filename = file.name.clone();
        if !filename.to_lowercase().ends_with(".xlsx") {
            filename.push_str(".xlsx");
        }
        
        let file_path = export_dir.join(&filename);
        
        // Decode base64 data
        let decoded = general_purpose::STANDARD.decode(&file.base64_data)
            .map_err(|e| format!("Failed to decode base64 for file {}: {}", filename, e))?;
        
        // Write file
        fs::write(&file_path, &decoded)
            .map_err(|e| format!("Failed to write file {}: {}", filename, e))?;
            
        // Validate
        if !file_path.exists() {
            return Err(format!("File {} was not created successfully", filename));
        }
        
        let metadata = fs::metadata(&file_path)
            .map_err(|e| format!("Failed to read metadata for file {}: {}", filename, e))?;
            
        let size = metadata.len();
        if size == 0 {
            return Err(format!("Created file {} was empty", filename));
        }
        
        file_names.push(filename);
        file_sizes.push(size);
    }
    
    Ok(ExportStats {
        desktop_path: desktop_dir.to_string_lossy().into_owned(),
        export_folder_path: export_dir.to_string_lossy().into_owned(),
        file_count: file_names.len(),
        file_names,
        file_sizes,
    })
}

#[derive(serde::Serialize)]
struct PickedFile {
    path: String,
    name: String,
    base64_data: String,
}

#[tauri::command]
fn pick_and_read_file() -> Result<Option<PickedFile>, String> {
    let file_path = rfd::FileDialog::new()
        .add_filter(
            "Excel & Spreadsheets",
            &[
                "xlsx", "xls", "xlsm", "xlsb", "xltx", "xltm", "xlt",
                "ods", "fods", "csv", "tsv", "txt", "xml", "slk", "dif", "dbf", "prn", "html", "htm"
            ],
        )
        .add_filter("All Files", &["*"])
        .pick_file();
        
    match file_path {
        Some(path) => {
            let data = fs::read(&path)
                .map_err(|e| format!("فشل قراءة الملف: {}", e))?;
            let base64_data = general_purpose::STANDARD.encode(&data);
            let name = path.file_name()
                .unwrap_or_default()
                .to_string_lossy()
                .into_owned();
            Ok(Some(PickedFile {
                path: path.to_string_lossy().into_owned(),
                name,
                base64_data,
            }))
        }
        None => Ok(None),
    }
}

#[tauri::command]
fn save_file_direct(path: String, base64_data: String) -> Result<(), String> {
    let file_path = PathBuf::from(&path);
    
    // Check if the file is an XLSX file
    let extension = file_path.extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or_default()
        .to_lowercase();
    if extension != "xlsx" && extension != "xls" && extension != "xlsm" {
        return Err("الملف المحدد ليس ملف إكسل صالح للتعديل المباشر.".to_string());
    }

    // Decode base64
    let decoded = general_purpose::STANDARD.decode(&base64_data)
        .map_err(|e| format!("فشل فك تشفير البيانات: {}", e))?;

    // Try to open file in write/create mode or check if writable (not locked by Excel)
    let mut options = fs::OpenOptions::new();
    options.write(true).create(true).truncate(true);
    
    let mut file = options.open(&file_path)
        .map_err(|e| {
            if e.kind() == std::io::ErrorKind::PermissionDenied {
                "الملف مفتوح حالياً في برنامج Excel أو محمي وغير قابل للكتابة. يرجى إغلاقه والمحاولة مجدداً.".to_string()
            } else {
                format!("فشل فتح الملف للكتابة: {}", e)
            }
        })?;

    use std::io::Write;
    file.write_all(&decoded)
        .map_err(|e| format!("فشل حفظ البيانات في الملف: {}", e))?;
        
    Ok(())
}

#[tauri::command]
fn open_folder(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![export_excel_files, open_folder, pick_and_read_file, save_file_direct])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
