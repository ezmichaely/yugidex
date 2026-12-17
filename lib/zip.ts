// Minimal ZIP writer, stored (uncompressed) entries only: JPEGs do not shrink anyway.
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zipWriter() {
  const central: Buffer[] = [];
  let offset = 0;
  return {
    entry(name: string, data: Buffer): Buffer {
      const file = Buffer.from(name, 'utf8');
      // Fields shared by the local header and the central directory record.
      const shared = Buffer.alloc(26);
      shared.writeUInt16LE(20, 0); // version needed
      shared.writeUInt16LE(0x0800, 2); // UTF-8 names
      shared.writeUInt32LE(0x00210000, 6); // 1980-01-01 00:00
      shared.writeUInt32LE(crc32(data), 10);
      shared.writeUInt32LE(data.length, 14);
      shared.writeUInt32LE(data.length, 18);
      shared.writeUInt16LE(file.length, 22);
      const local = Buffer.concat([Buffer.from('PK\x03\x04', 'binary'), shared, file, data]);

      const record = Buffer.alloc(46);
      record.write('PK\x01\x02', 0, 'binary');
      record.writeUInt16LE(20, 4); // version made by
      shared.copy(record, 6);
      record.writeUInt32LE(offset, 42);
      central.push(Buffer.concat([record, file]));
      offset += local.length;
      return local;
    },
    end(): Buffer {
      const directory = Buffer.concat(central);
      const tail = Buffer.alloc(22);
      tail.write('PK\x05\x06', 0, 'binary');
      tail.writeUInt16LE(central.length, 8);
      tail.writeUInt16LE(central.length, 10);
      tail.writeUInt32LE(directory.length, 12);
      tail.writeUInt32LE(offset, 16);
      return Buffer.concat([directory, tail]);
    },
  };
}
