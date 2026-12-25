# NEURA

[Open NEURA online](https://looka-info.github.io/Neura/) · [Source and user guide](https://github.com/Looka-info/Neura)

Requires Node.js 20 or newer. Install the browser app and run it locally.

~~~sh
npm install -g https://github.com/Looka-info/Neura/releases/download/v0.1.0/looka-info-neura-0.1.0.tgz
neura
~~~

The launcher opens http://127.0.0.1:4173/ in your browser. Press Ctrl+C to stop. Use neura --no-open to start without opening a window. Use neura --port 4174 to change the port.

Vaults belong to the browser profile and site address, including the port. Keep the same address to reopen your data. Export a vault backup before changing browsers, switching from the hosted site or clearing site data. This package serves the browser edition locally. Native filesystem integration requires the desktop edition.
