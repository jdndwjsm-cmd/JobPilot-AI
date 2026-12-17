/* Zero-dependency browser OpenXML (.docx) builder for synthetic public-demo greeting exports.
 * Produces a valid ZIP archive (Store method, IEEE 802.3 CRC32) with standard WordprocessingML parts.
 */
(() => {
  'use strict';

  const encoder = new TextEncoder();

  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function xmlEsc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function buildZip(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data));
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true); // Local file header signature
      lv.setUint16(4, 20, true);         // Version needed
      lv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
      lv.setUint16(8, 0, true);          // Compression method: 0 (store)
      lv.setUint16(10, 0, true);         // Mod time
      lv.setUint16(12, 0x5990, true);    // Mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true); // Central directory signature
      cv.setUint16(4, 20, true);         // Version made by
      cv.setUint16(6, 20, true);         // Version needed
      cv.setUint16(8, 0x0800, true);     // UTF-8 flag
      cv.setUint16(10, 0, true);         // Store
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5990, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + size;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalSize = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalSize);
    let pos = 0;
    for (const part of localParts) { out.set(part, pos); pos += part.length; }
    for (const part of centralParts) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  function paragraphXml(text, { bold = false, sizeHalfPt = 22, color = '17211C', spaceAfter = 140 } = {}) {
    const rPr = `<w:rPr>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${sizeHalfPt}"/><w:szCs w:val="${sizeHalfPt}"/></w:rPr>`;
    const lines = String(text ?? '').split(/\r?\n/);
    const runs = lines.map((line, idx) => `${idx > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEsc(line)}</w:t>`).join('');
    return `<w:p><w:pPr><w:spacing w:after="${spaceAfter}"/></w:pPr><w:r>${rPr}${runs}</w:r></w:p>`;
  }

  function buildGreetingsDocxBase64({ title = 'JobPilot V2.0 公开模拟沟通文案导出', items = [] } = {}) {
    const paragraphs = [
      paragraphXml(title, { bold: true, sizeHalfPt: 32, color: '1F4F3B', spaceAfter: 160 }),
      paragraphXml('说明：本文件由 JobPilot V2.0 纯静态公开模拟环境在浏览器本地生成，仅含合成示例数据与人工核校文案，不包含真实求职隐私，绝不自动发送。', { sizeHalfPt: 18, color: '5C6E66', spaceAfter: 240 }),
    ];

    items.forEach((item, idx) => {
      paragraphs.push(paragraphXml(`${idx + 1}. ${item.company || '合成公司'} · ${item.title || '合成岗位'}（${item.city || '城市 A'} · ${item.platform || 'BOSS'}）`, { bold: true, sizeHalfPt: 24, color: '17211C', spaceAfter: 80 }));
      paragraphs.push(paragraphXml(`状态：${item.approved ? '已人审定稿' : '草稿待核校'} ｜ 版本：v${item.version_number || 1} ｜ 字数：${Array.from(String(item.text || '')).length} 字`, { sizeHalfPt: 18, color: '476257', spaceAfter: 100 }));
      paragraphs.push(paragraphXml(item.text || '（无正文）', { sizeHalfPt: 22, color: '17211C', spaceAfter: 220 }));
    });

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join('\n    ')}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const zipBytes = buildZip([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: relsXml },
      { name: 'word/document.xml', data: documentXml },
    ]);

    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < zipBytes.length; i += chunk) {
      binary += String.fromCharCode(...zipBytes.subarray(i, i + chunk));
    }
    return {
      base64: btoa(binary),
      byteLength: zipBytes.length,
    };
  }

  globalThis.JobPilotPublicDocx = Object.freeze({
    buildGreetingsDocxBase64,
  });
})();
