import struct
import sys
from pathlib import Path
source, dest = map(Path, sys.argv[1:3])
chunks = []
for code, size in [('icp4',16),('icp5',32),('icp6',64),('ic07',128),('ic08',256),('ic09',512),('ic10',1024)]:
    data = (source / f'icon_{size}.png').read_bytes()
    chunks.append(code.encode('ascii') + struct.pack('>I',len(data)+8) + data)
body = b''.join(chunks)
dest.write_bytes(b'icns' + struct.pack('>I',len(body)+8) + body)
