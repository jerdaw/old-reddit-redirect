import { readdirSync, readFileSync, statSync, writeFileSync } from "fs";
import { join, relative, sep } from "path";

const CRC32_TABLE = new Uint32Array(256);

for (let i = 0; i < CRC32_TABLE.length; i += 1) {
  let value = i;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  CRC32_TABLE[i] = value >>> 0;
}

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) {
    value = CRC32_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function toZipPath(filePath) {
  return filePath.split(sep).join("/").replace(/\\/g, "/");
}

function getDosDateTime(date) {
  const year = Math.min(2107, Math.max(1980, date.getFullYear()));
  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);
  const dosDate =
    ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();

  return { dosDate, dosTime };
}

function collectFiles(sourceDir, currentDir = sourceDir) {
  const entries = [];
  const names = readdirSync(currentDir).sort();

  for (const name of names) {
    if (name === ".DS_Store") {
      continue;
    }

    const fullPath = join(currentDir, name);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      entries.push(...collectFiles(sourceDir, fullPath));
      continue;
    }

    if (!stats.isFile()) {
      continue;
    }

    entries.push({
      data: readFileSync(fullPath),
      modifiedAt: stats.mtime,
      name: toZipPath(relative(sourceDir, fullPath)),
    });
  }

  return entries;
}

function createLocalHeader(entry, nameBuffer, offset) {
  const { dosDate, dosTime } = getDosDateTime(entry.modifiedAt);
  const header = Buffer.alloc(30 + nameBuffer.length);

  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6);
  header.writeUInt16LE(0, 8);
  header.writeUInt16LE(dosTime, 10);
  header.writeUInt16LE(dosDate, 12);
  header.writeUInt32LE(entry.crc, 14);
  header.writeUInt32LE(entry.data.length, 18);
  header.writeUInt32LE(entry.data.length, 22);
  header.writeUInt16LE(nameBuffer.length, 26);
  header.writeUInt16LE(0, 28);
  nameBuffer.copy(header, 30);

  return {
    header,
    centralDirectory: createCentralDirectoryHeader(entry, nameBuffer, offset),
  };
}

function createCentralDirectoryHeader(entry, nameBuffer, offset) {
  const { dosDate, dosTime } = getDosDateTime(entry.modifiedAt);
  const header = Buffer.alloc(46 + nameBuffer.length);

  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0x0800, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(dosTime, 12);
  header.writeUInt16LE(dosDate, 14);
  header.writeUInt32LE(entry.crc, 16);
  header.writeUInt32LE(entry.data.length, 20);
  header.writeUInt32LE(entry.data.length, 24);
  header.writeUInt16LE(nameBuffer.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(0, 38);
  header.writeUInt32LE(offset, 42);
  nameBuffer.copy(header, 46);

  return header;
}

function createEndOfCentralDirectory(entryCount, centralSize, centralOffset) {
  const header = Buffer.alloc(22);

  header.writeUInt32LE(0x06054b50, 0);
  header.writeUInt16LE(0, 4);
  header.writeUInt16LE(0, 6);
  header.writeUInt16LE(entryCount, 8);
  header.writeUInt16LE(entryCount, 10);
  header.writeUInt32LE(centralSize, 12);
  header.writeUInt32LE(centralOffset, 16);
  header.writeUInt16LE(0, 20);

  return header;
}

export function createZipFromDirectory(sourceDir, zipPath) {
  const fileParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of collectFiles(sourceDir)) {
    const entry = { ...file, crc: crc32(file.data) };
    const nameBuffer = Buffer.from(entry.name, "utf8");
    const { header, centralDirectory } = createLocalHeader(
      entry,
      nameBuffer,
      offset
    );

    fileParts.push(header, entry.data);
    centralParts.push(centralDirectory);
    offset += header.length + entry.data.length;
  }

  const centralOffset = offset;
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = createEndOfCentralDirectory(
    centralParts.length,
    centralSize,
    centralOffset
  );

  writeFileSync(zipPath, Buffer.concat([...fileParts, ...centralParts, end]));
}

export function listZipEntries(zipPath) {
  const buffer = readFileSync(zipPath);
  const endSignature = 0x06054b50;
  let endOffset = -1;

  for (let index = buffer.length - 22; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === endSignature) {
      endOffset = index;
      break;
    }
  }

  if (endOffset === -1) {
    throw new Error("Zip end of central directory not found");
  }

  const entryCount = buffer.readUInt16LE(endOffset + 10);
  let centralOffset = buffer.readUInt32LE(endOffset + 16);
  const entries = [];

  for (let index = 0; index < entryCount; index += 1) {
    if (buffer.readUInt32LE(centralOffset) !== 0x02014b50) {
      throw new Error("Invalid zip central directory entry");
    }

    const nameLength = buffer.readUInt16LE(centralOffset + 28);
    const extraLength = buffer.readUInt16LE(centralOffset + 30);
    const commentLength = buffer.readUInt16LE(centralOffset + 32);
    const nameStart = centralOffset + 46;
    const nameEnd = nameStart + nameLength;

    entries.push(buffer.subarray(nameStart, nameEnd).toString("utf8"));
    centralOffset = nameEnd + extraLength + commentLength;
  }

  return entries;
}
