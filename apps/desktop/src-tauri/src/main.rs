#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod journal;
mod locations;
use serde_json::{json, Value};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::Manager;
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
#[derive(Default)]
struct Store {
    root: PathBuf,
    current: Option<Value>,
}
fn check(id: &str) -> Result<&str> {
    if id.len() != 36 || !id.bytes().all(|c| c.is_ascii_hexdigit() || c == b'-') {
        return Err("Invalid ID".into());
    }
    Ok(id)
}
fn safe(dir: &Path, leaf: &str) -> Result<PathBuf> {
    let p = dir.join(leaf);
    if let Ok(m) = p.symlink_metadata() {
        #[cfg(windows)]
        {
            use std::os::windows::fs::MetadataExt;
            if m.file_attributes() & 1024 != 0 {
                return Err("Reparse point".into());
            }
        }
        if m.is_symlink() {
            return Err("Symlink".into());
        }
    }
    Ok(p)
}
fn atomic(path: &Path, data: &[u8]) -> Result<()> {
    let mut tmp = tempfile::NamedTempFile::new_in(path.parent().unwrap())?;
    tmp.write_all(data)?;
    tmp.as_file().sync_all()?;
    tmp.persist(path)?;
    Ok(())
}
fn items(v: &Value) -> Result<&Vec<Value>> {
    Ok(v.as_array().ok_or("Invalid list")?)
}
fn files(dir: &Path, v: &Value) -> Result<Vec<(PathBuf, String)>> {
    let mut out = vec![];
    for (key, folder, ext) in [("notes", "Notes", "md"), ("boards", "Canvases", "json")] {
        let sub = safe(dir, folder)?;
        fs::create_dir_all(&sub)?;
        for d in items(&v[key])? {
            let id = check(d["id"].as_str().ok_or("Missing id")?)?;
            let body = if key == "notes" {
                d["body"].as_str().ok_or("Invalid Markdown")?.to_string()
            } else {
                serde_json::to_string_pretty(d)?
            };
            out.push((safe(&sub, &format!("{id}.{ext}"))?, body))
        }
    }
    Ok(out)
}
fn index(dir: &Path, data: &Value) -> Result<()> {
    let mut db = rusqlite::Connection::open(safe(dir, "index.sqlite")?)?;
    let tx = db.transaction()?;
    tx.execute_batch("CREATE VIRTUAL TABLE IF NOT EXISTS notes USING fts5(id UNINDEXED,title,body); DELETE FROM notes;")?;
    for n in items(&data["notes"])? {
        if n["trash"] != true {
            tx.execute(
                "INSERT INTO notes VALUES(?,?,?)",
                [n["id"].as_str(), n["title"].as_str(), n["body"].as_str()],
            )?;
        }
    }
    tx.commit()?;
    Ok(())
}
fn lookup(dir: &Path, q: &str) -> Result<Vec<String>> {
    let db = rusqlite::Connection::open(safe(dir, "index.sqlite")?)?;
    let mut statement =
        db.prepare("SELECT id FROM notes WHERE notes MATCH ? ORDER BY rank LIMIT 200")?;
    let rows = statement.query_map([q], |r| r.get::<_, String>(0))?;
    Ok(rows.collect::<rusqlite::Result<Vec<_>>>()?)
}
impl Store {
    fn load(&mut self, id: &str) -> Result<Value> {
        let dir = self.dir(id)?;
        journal::recover(&dir)?;
        let mut row: Value = serde_json::from_slice(&fs::read(safe(&dir, "workspace.json")?)?)?;
        if row["id"] != id || row["data"]["id"] != id {
            return Err("Vault identity mismatch".into());
        }
        let count = items(&row["data"]["notes"])?.len();
        for (i, (p, _)) in files(&dir, &row["data"])?.into_iter().enumerate() {
            let s = fs::read_to_string(p)?;
            if i < count {
                row["data"]["notes"][i]["body"] = json!(s)
            } else {
                let b: Value = serde_json::from_str(&s)?;
                if b["id"] != row["data"]["boards"][i - count]["id"] {
                    return Err("Canvas ID mismatch".into());
                }
                row["data"]["boards"][i - count] = b;
            }
        }
        index(&dir, &row["data"])?;
        self.current = Some(row.clone());
        Ok(row)
    }
    fn changed(&self, id: &str) -> Result<bool> {
        let dir = self.dir(id)?;
        let Some(row) = &self.current else {
            return Ok(false);
        };
        if row["id"] != id {
            return Ok(false);
        }
        let disk: Value = serde_json::from_slice(&fs::read(safe(&dir, "workspace.json")?)?)?;
        if disk["rev"] != row["rev"] {
            return Ok(true);
        }
        for (p, expected) in files(&dir, &row["data"])? {
            let text = fs::read_to_string(&p)?;
            if text != expected
                && !(p.extension().unwrap() == "json"
                    && serde_json::from_str::<Value>(&text)?
                        == serde_json::from_str::<Value>(&expected)?)
            {
                return Ok(true);
            }
        }
        Ok(false)
    }
    fn save(&mut self, data: Value, rev: u64) -> Result<()> {
        let id = check(data["id"].as_str().ok_or("Missing vault ID")?)?;
        let dir = self.dir(id)?;
        let meta = safe(&dir, "workspace.json")?;
        let mut baseline = std::collections::HashMap::new();
        if rev == 0 {
            fs::create_dir(&dir)?
        } else {
            let old = self.current.as_ref().ok_or("Reopen vault")?;
            let disk: Value = serde_json::from_slice(&fs::read(&meta)?)?;
            if old["id"] != id || old["rev"] != rev || disk["rev"] != rev {
                return Err("Vault changed. Export edits and reopen.".into());
            }
            for (p, s) in files(&dir, &old["data"])? {
                baseline.insert(p, s);
            }
        }

        for (p, s) in files(&dir, &data)? {
            let old = baseline.get(&p);
            if old == Some(&s) {
                continue;
            }
            if let Some(before) = old {
                let content = fs::read_to_string(&p)?;
                if content != *before
                    && !(p.extension().unwrap() == "json"
                        && serde_json::from_str::<Value>(&content)?
                            == serde_json::from_str::<Value>(before)?)
                {
                    return Err("External edit detected. Export edits and reopen.".into());
                }
            } else if p.try_exists()? {
                return Err("File already exists".into());
            }
        }
        let row = json!({"id":id,"rev":rev+1,"name":data["name"],"data":data});
        let previous = if rev == 0 {
            &Value::Null
        } else {
            self.current.as_ref().unwrap()
        };
        journal::prepare(&dir, previous, &row)?;
        journal::recover(&dir)?;
        self.current = Some(row);
        Ok(())
    }
}
type State<'a> = tauri::State<'a, Mutex<Store>>;
#[tauri::command]
fn list(state: State<'_>) -> std::result::Result<Vec<Value>, String> {
    let s = state.lock().unwrap();
    let mut out = s.external().map_err(|e| e.to_string())?;
    for entry in fs::read_dir(&s.root).map_err(|e| e.to_string())?.flatten() {
        let id = entry.file_name().to_string_lossy().into_owned();
        if check(&id).is_err() {
            continue;
        }
        if let Ok(p) = safe(&s.root, &id).and_then(|d| safe(&d, "workspace.json")) {
            if !p.exists() {
                if let Some(dir) = p.parent() {
                    journal::recover(dir).map_err(|e| e.to_string())?;
                }
            }
            if let Ok(bytes) = fs::read(p) {
                if let Ok(v) = serde_json::from_slice::<Value>(&bytes) {
                    out.push(json!({"id":id,"name":v["name"]}))
                }
            }
        }
    }
    Ok(out)
}
#[tauri::command]
fn read(state: State<'_>, id: String) -> std::result::Result<Value, String> {
    state.lock().unwrap().load(&id).map_err(|e| e.to_string())
}
#[tauri::command]
fn write(state: State<'_>, data: Value, rev: u64) -> std::result::Result<(), String> {
    state
        .lock()
        .unwrap()
        .save(data, rev)
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn changed(state: State<'_>, id: String) -> std::result::Result<bool, String> {
    state
        .lock()
        .unwrap()
        .changed(&id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
fn search(state: State<'_>, id: String, q: String) -> std::result::Result<Vec<String>, String> {
    let store = state.lock().unwrap();
    if store.current.as_ref().map(|v| v["id"].as_str()) != Some(Some(&id)) {
        return Err("Inactive vault".into());
    }
    store
        .dir(&id)
        .and_then(|dir| lookup(&dir, &q))
        .map_err(|e| e.to_string())
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let root = app.path().app_data_dir()?.join("Vaults");
            fs::create_dir_all(&root)?;
            app.manage(Mutex::new(Store {
                root,
                current: None,
            }));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list,
            read,
            write,
            search,
            changed,
            locations::pick_location
        ])
        .run(tauri::generate_context!())
        .unwrap()
}
#[test]
fn conflict() {
    let root = tempfile::tempdir().unwrap();
    let mut s = Store {
        root: root.path().into(),
        current: None,
    };
    let id = "12345678-1234-4234-a234-123456789abc";
    let mut v = json!({"id":id,"notes":[{"id":id,"body":"local"}],"boards":[]});
    s.save(v.clone(), 0).unwrap();
    let p = root.path().join(id).join("Notes").join(format!("{id}.md"));
    assert!(!s.changed(id).unwrap());
    fs::write(&p, "external").unwrap();
    assert!(s.changed(id).unwrap());
    v["notes"][0]["body"] = json!("new");
    assert!(s.save(v, 1).is_err());
    assert_eq!(s.load(id).unwrap()["data"]["notes"][0]["body"], "external");
    let dir = root.path().join(id);
    assert_eq!(lookup(&dir, "external").unwrap(), vec![id]);
    fs::remove_file(dir.join("index.sqlite")).unwrap();
    s.load(id).unwrap();
    assert_eq!(lookup(&dir, "external").unwrap(), vec![id]);
    assert!(check("../../outside").is_err())
}
