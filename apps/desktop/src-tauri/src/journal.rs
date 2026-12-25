use super::*;

pub fn prepare(dir: &Path, previous: &Value, next: &Value) -> Result<()> {
    let path = safe(dir, "pending.json")?;
    let mut f = tempfile::NamedTempFile::new_in(dir)?;
    serde_json::to_writer(&mut f, &json!({"previous":previous,"next":next}))?;
    f.as_file().sync_all()?;
    f.persist_noclobber(path)?;
    Ok(())
}
pub fn recover(dir: &Path) -> Result<()> {
    let pending = safe(dir, "pending.json")?;
    if !pending.try_exists()? {
        return Ok(());
    }
    let txn: Value = serde_json::from_slice(&fs::read(&pending)?)?;
    let previous = &txn["previous"];
    let next = &txn["next"];
    let id = check(next["id"].as_str().ok_or("Invalid journal")?)?;
    if dir.file_name().and_then(|s| s.to_str()) != Some(id) || next["data"]["id"] != id {
        return Err("Journal ID mismatch".into());
    }
    let meta = safe(dir, "workspace.json")?;
    let disk = if meta.try_exists()? {
        serde_json::from_slice::<Value>(&fs::read(&meta)?)?
    } else {
        Value::Null
    };
    if disk != *next && disk["rev"] != previous["rev"] {
        return Err("Journal revision conflict".into());
    }
    let baseline = if previous.is_null() {
        vec![]
    } else {
        files(dir, &previous["data"])?
    }
    .into_iter()
    .collect::<std::collections::HashMap<_, _>>();
    let mut writes = vec![];
    for (p, s) in files(dir, &next["data"])? {
        let before = baseline.get(&p);
        if before == Some(&s) {
            continue;
        }
        let current = if p.try_exists()? {
            Some(fs::read_to_string(&p)?)
        } else {
            None
        };
        if current.as_ref() == Some(&s) {
            continue;
        }
        let equivalent = if let (Some(a), Some(b)) = (&current, before) {
            p.extension().unwrap() == "json"
                && serde_json::from_str::<Value>(a)? == serde_json::from_str::<Value>(b)?
        } else {
            false
        };
        if current.as_ref() != before && !equivalent {
            return Err(format!("Recovery paused for external edit in {}. Preserve pending.json and the edited file before reconciling.",p.display()).into());
        }
        writes.push((p, current, s));
    }
    for (p, old, s) in writes {
        if let Some(expected) = old {
            if fs::read_to_string(&p)? != expected {
                return Err("File changed during recovery".into());
            }
            atomic(&p, s.as_bytes())?;
        } else {
            let mut tmp = tempfile::NamedTempFile::new_in(p.parent().unwrap())?;
            tmp.write_all(s.as_bytes())?;
            tmp.as_file().sync_all()?;
            tmp.persist_noclobber(p)?;
        }
    }
    atomic(&meta, &serde_json::to_vec(next)?)?;
    if previous["data"]["notes"] != next["data"]["notes"] {
        index(dir, &next["data"])?
    }
    fs::remove_file(pending)?;
    Ok(())
}
#[test]
fn resumes_partial_write_and_preserves_conflicts() {
    let root = tempfile::tempdir().unwrap();
    let id = "12345678-1234-4234-a234-123456789abc";
    let other = "22345678-1234-4234-a234-123456789abc";
    let dir = root.path().join(id);
    fs::create_dir(&dir).unwrap();
    let row = json!({"id":id,"rev":1,"data":{"id":id,"notes":[{"id":id,"body":"one"},{"id":other,"body":"two"}],"boards":[]}});
    prepare(&dir, &Value::Null, &row).unwrap();
    let paths = files(&dir, &row["data"]).unwrap();
    fs::write(&paths[0].0, "one").unwrap();
    recover(&dir).unwrap();
    recover(&dir).unwrap();
    assert_eq!(fs::read_to_string(&paths[1].0).unwrap(), "two");
    let mut next = row.clone();
    next["rev"] = json!(2);
    next["data"]["notes"][1]["body"] = json!("new");
    prepare(&dir, &row, &next).unwrap();
    fs::write(&paths[1].0, "outside").unwrap();
    assert!(recover(&dir).is_err());
    assert_eq!(fs::read_to_string(&paths[1].0).unwrap(), "outside");
    assert!(dir.join("pending.json").exists())
}
