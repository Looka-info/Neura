use super::*;
use std::collections::BTreeMap;
type Registry = BTreeMap<String, PathBuf>;

impl Store {
    fn registry(&self) -> Result<Registry> {
        let p = safe(&self.root, "locations.json")?;
        if !p.try_exists()? {
            return Ok(Registry::new());
        }
        Ok(serde_json::from_slice(&fs::read(p)?)?)
    }
    pub fn dir(&self, id: &str) -> Result<PathBuf> {
        check(id)?;
        let local = safe(&self.root, id)?;
        if local.try_exists()? {
            return Ok(local);
        }
        if let Some(parent) = self.registry()?.get(id) {
            if parent.canonicalize()? != *parent {
                return Err("Vault location changed".into());
            }
            return safe(parent, id);
        }
        Ok(local)
    }
    fn register(&self, parent: &Path, id: &str, existing: bool) -> Result<()> {
        check(id)?;
        let root = parent.canonicalize()?;
        let dir = safe(&root, id)?;
        if !existing && dir.try_exists()? {
            return Err("Vault already exists".into());
        }
        if existing {
            let row: Value = serde_json::from_slice(&fs::read(safe(&dir, "workspace.json")?)?)?;
            if row["id"] != id || row["data"]["id"] != id {
                return Err("Folder and vault ID do not match".into());
            }
        }
        let local = safe(&self.root, id)?;
        if local.try_exists()? && local.canonicalize()? != dir.canonicalize()? {
            return Err("A local vault already has this ID".into());
        }
        let mut entries = self.registry()?;
        if let Some(old) = entries.get(id) {
            if old != &root && safe(old, id)?.try_exists()? {
                return Err("Another registered vault has this ID".into());
            }
        }
        entries.insert(id.into(), root);
        atomic(
            &safe(&self.root, "locations.json")?,
            &serde_json::to_vec(&entries)?,
        )
    }
    pub fn external(&self) -> Result<Vec<Value>> {
        let mut out = vec![];
        for (id, parent) in self.registry()? {
            if safe(&self.root, check(&id)?)?.try_exists()? {
                continue;
            }
            if let Ok(bytes) = safe(&parent, &id)
                .and_then(|p| safe(&p, "workspace.json"))
                .and_then(|p| Ok(fs::read(p)?))
            {
                if let Ok(row) = serde_json::from_slice::<Value>(&bytes) {
                    if row["id"] == id {
                        out.push(json!({"id":id,"name":row["name"]}))
                    }
                }
            }
        }
        Ok(out)
    }
}
#[tauri::command]
pub async fn pick_location(
    state: State<'_>,
    new_id: Option<String>,
) -> std::result::Result<Option<Value>, String> {
    let title = if new_id.is_some() {
        "Choose a parent folder for the new vault"
    } else {
        "Open a NEURA vault folder containing workspace.json"
    };
    let Some(chosen) = rfd::AsyncFileDialog::new()
        .set_title(title)
        .pick_folder()
        .await
    else {
        return Ok(None);
    };
    let store = state.lock().unwrap();
    let selection = chosen.path();
    let (parent, id, existing) = if let Some(id) = new_id {
        (selection, id, false)
    } else {
        (
            selection.parent().ok_or("Invalid location")?,
            selection
                .file_name()
                .and_then(|x| x.to_str())
                .ok_or("Invalid folder")?
                .to_string(),
            true,
        )
    };
    store
        .register(parent, &id, existing)
        .map_err(|e| e.to_string())?;
    Ok(Some(
        json!({"id":id,"path":parent.join(&id).display().to_string()}),
    ))
}
#[test]
fn portable_vault() {
    let root = tempfile::tempdir().unwrap();
    let parent = tempfile::tempdir().unwrap();
    let mut s = Store {
        root: root.path().into(),
        current: None,
    };
    let id = "12345678-1234-4234-a234-123456789abc";
    s.register(parent.path(), id, false).unwrap();
    s.save(json!({"id":id,"name":"Travel","notes":[],"boards":[]}), 0)
        .unwrap();
    assert!(parent.path().join(id).join("workspace.json").exists());
    let other = tempfile::tempdir().unwrap();
    let mut t = Store {
        root: other.path().into(),
        current: None,
    };
    t.register(parent.path(), id, true).unwrap();
    assert_eq!(t.external().unwrap().len(), 1);
    assert_eq!(t.load(id).unwrap()["name"], "Travel");
    assert!(t.register(parent.path(), "../x", false).is_err())
}

