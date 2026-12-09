# Global Atlas navigation from a fresh public landing URL

With the exact verified QPlus-era public assets, the Global atlas link from a bare landing URL resolved to the document query `?at-atlas-view=workspace` and loaded Overview again. The same link from an explicit Overview hash already opened the right workspace. This was reproduced on desktop and mobile viewport sizes by activating the actual navigation link.

The Atlas entry now falls back to the existing Overview hash when the starting route is bare. It generates the existing shareable Atlas URL, focuses the workspace heading, and keeps native Back/Forward. Other Atlas entry scopes, status data, evidence and map packages are unchanged. Browser tests cover ordinary activation, the default hash root, and re-opening the exact generated URL. This is not a physical-device, screen-reader or participant acceptance test.
