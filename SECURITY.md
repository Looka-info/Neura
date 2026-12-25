# Privacy and security
Use a private repository security advisory for sensitive reports when available. Otherwise request a private contact from the maintainer before disclosing details. Use synthetic vaults for reproduction.

Data is stored in plaintext. Protect the local account and backup copies. No telemetry or cloud account is required. NORA transmits only on explicit requests. Provider credentials live in memory. Avoid untrusted gateways. Generated text and imported Markdown are untrusted. Never run imported code. No third-party plugin execution is supported.

Use one desktop instance per vault. Conflict checks and atomic file replacement cannot prevent every race or guarantee multi-file recovery. External changes are polled while active. Avoid editing the same file simultaneously. Settings backups include history and deleted material. Review them before sharing. This preview has not undergone a full security audit.
NORA records approved and rejected document decisions in vault metadata. Undo snapshots contain private document bodies. Keep exports and ZIP archives private. Extension JSON is interpreted by a built-in worker with fixed operations. Review permission prompts before granting activeText. Open only trusted native vault folders. File identity checks and recovery do not make arbitrary local directories safe.
