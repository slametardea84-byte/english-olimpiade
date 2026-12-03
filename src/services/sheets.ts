export interface SheetSubmissionRow {
  timestamp: string;
  studentName: string;
  school: string;
  className: string;
  chapterTitle: string;
  correctCount: number;
  totalQuestions: number;
  scorePct: number;
  reflection: string;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed.replace(/[^a-zA-Z0-9-_]/g, '');
}

export async function createTeacherSpreadsheet(
  accessToken: string,
  title: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [{ properties: { title: 'RekapNilai' } }],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Gagal membuat Google Sheet: ${errText}`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
  };

  // Add header row
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values/RekapNilai!A1:I1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [
          [
            'Waktu Kirim',
            'Nama Siswa',
            'Asal Sekolah',
            'Kelas',
            'Bab Materi',
            'Jawaban Benar',
            'Total Soal',
            'Skor (%)',
            'Refleksi Siswa',
          ],
        ],
      }),
    }
  );

  return created;
}

export async function appendRowToGoogleSheet(
  accessToken: string,
  spreadsheetIdOrUrl: string,
  row: SheetSubmissionRow
): Promise<void> {
  const spreadsheetId = extractSpreadsheetId(spreadsheetIdOrUrl);
  if (!spreadsheetId) {
    throw new Error('ID atau tautan Google Sheet tidak valid.');
  }

  // First fetch spreadsheet metadata to avoid hardcoding "Sheet1"
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`Tidak dapat membaca spreadsheet: ${errText}`);
  }
  const meta = (await metaRes.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  const firstTab = meta.sheets?.[0]?.properties?.title || 'Sheet1';
  const range = `${firstTab}!A1`;

  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [
          [
            row.timestamp,
            row.studentName,
            row.school,
            row.className,
            row.chapterTitle,
            row.correctCount,
            row.totalQuestions,
            row.scorePct,
            row.reflection,
          ],
        ],
      }),
    }
  );

  if (!appendRes.ok) {
    const errText = await appendRes.text();
    throw new Error(`Gagal mengirim baris ke Google Sheet: ${errText}`);
  }
}

export async function readTeacherSheetRows(
  accessToken: string,
  spreadsheetIdOrUrl: string
): Promise<string[][]> {
  const spreadsheetId = extractSpreadsheetId(spreadsheetIdOrUrl);
  if (!spreadsheetId) throw new Error('ID Google Sheet tidak valid.');

  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!metaRes.ok) {
    throw new Error('Gagal membaca metadata spreadsheet.');
  }
  const meta = (await metaRes.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  const firstTab = meta.sheets?.[0]?.properties?.title || 'Sheet1';
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(`${firstTab}!A1:I100`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error('Gagal membaca isi Google Sheet.');
  }
  const data = (await res.json()) as { values?: string[][] };
  return data.values || [];
}
