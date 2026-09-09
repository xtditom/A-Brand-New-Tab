"""Package the validated dist directory; no source, tooling, or dependencies."""
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

version = json.loads(Path('dist/manifest.json').read_text())['version']
Path('release').mkdir(exist_ok=True)
target = Path(f'release/still-{version}.zip')
with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
    for file in sorted(Path('dist').rglob('*')):
        if file.is_file():
            info = ZipInfo(file.relative_to('dist').as_posix(), date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, file.read_bytes())
print(f'Created {target} ({target.stat().st_size:,} bytes)')
