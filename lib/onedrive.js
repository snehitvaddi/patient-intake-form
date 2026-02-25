import ExcelJS from 'exceljs';

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';

/**
 * Get an access token using Azure AD client credentials flow.
 */
export async function getAccessToken() {
  const tokenUrl = `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/token`;

  const body = new URLSearchParams({
    client_id: process.env.AZURE_CLIENT_ID,
    client_secret: process.env.AZURE_CLIENT_SECRET,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  });

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`Failed to get access token: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

/**
 * Upload a file to OneDrive using simple upload (files up to 4 MB).
 * For larger files, creates an upload session.
 */
export async function uploadFile(token, filePath, fileBuffer) {
  const userEmail = process.env.ONEDRIVE_USER_EMAIL;
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');

  // Files > 3.5 MB use upload session for safety margin
  if (fileBuffer.length > 3.5 * 1024 * 1024) {
    return uploadLargeFile(token, filePath, fileBuffer);
  }

  const url = `${GRAPH_BASE}/users/${userEmail}/drive/root:/${encodedPath}:/content`;

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/pdf',
    },
    body: fileBuffer,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Upload failed for ${filePath}: ${err}`);
  }
  return res.json();
}

/**
 * Upload a large file using an upload session (supports files up to 250 GB).
 */
async function uploadLargeFile(token, filePath, fileBuffer) {
  const userEmail = process.env.ONEDRIVE_USER_EMAIL;
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');

  const sessionUrl = `${GRAPH_BASE}/users/${userEmail}/drive/root:/${encodedPath}:/createUploadSession`;
  const sessionRes = await fetch(sessionUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      item: { '@microsoft.graph.conflictBehavior': 'rename' },
    }),
  });

  if (!sessionRes.ok) {
    const err = await sessionRes.text();
    throw new Error(`Failed to create upload session: ${err}`);
  }

  const { uploadUrl } = await sessionRes.json();

  const chunkSize = 10 * 1024 * 1024;
  const totalSize = fileBuffer.length;

  for (let start = 0; start < totalSize; start += chunkSize) {
    const end = Math.min(start + chunkSize, totalSize);
    const chunk = fileBuffer.slice(start, end);

    const chunkRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Length': String(chunk.length),
        'Content-Range': `bytes ${start}-${end - 1}/${totalSize}`,
      },
      body: chunk,
    });

    if (!chunkRes.ok && chunkRes.status !== 202) {
      const err = await chunkRes.text();
      throw new Error(`Chunk upload failed: ${err}`);
    }
  }
}

/**
 * Get the web URL of a folder on OneDrive.
 */
export async function getFolderWebUrl(token, folderPath) {
  const userEmail = process.env.ONEDRIVE_USER_EMAIL;
  const encodedPath = folderPath.split('/').map(encodeURIComponent).join('/');
  const url = `${GRAPH_BASE}/users/${userEmail}/drive/root:/${encodedPath}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) return '';

  const data = await res.json();
  return data.webUrl || '';
}

/**
 * Download a file from OneDrive. Returns null if file doesn't exist.
 */
async function downloadFile(token, filePath) {
  const userEmail = process.env.ONEDRIVE_USER_EMAIL;
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const url = `${GRAPH_BASE}/users/${userEmail}/drive/root:/${encodedPath}:/content`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Download failed: ${err}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

/**
 * Update (or create) the submissions Excel tracker on OneDrive.
 */
export async function updateSubmissionTracker(token, submissionRow) {
  const folderPath = process.env.ONEDRIVE_FOLDER_PATH;
  const excelPath = `${folderPath}/Submissions.xlsx`;

  let workbook = new ExcelJS.Workbook();
  let worksheet;

  // Try to download the existing Excel file
  const existing = await downloadFile(token, excelPath);

  if (existing) {
    await workbook.xlsx.load(existing);
    worksheet = workbook.getWorksheet('Submissions');
  }

  if (!worksheet) {
    workbook = new ExcelJS.Workbook();
    workbook.creator = 'Patient Intake Form';
    worksheet = workbook.addWorksheet('Submissions');

    worksheet.columns = [
      { header: 'Submission Date', key: 'date', width: 22 },
      { header: 'Patient Name', key: 'patient', width: 25 },
      { header: 'Patient Phone', key: 'phone', width: 18 },
      { header: 'Insurance Provider', key: 'insurance', width: 25 },
      { header: 'Policy Number', key: 'policy', width: 18 },
      { header: 'Group Number', key: 'group', width: 18 },
      { header: 'Folder Name', key: 'folderName', width: 40 },
      { header: 'Documents', key: 'documents', width: 35 },
      { header: 'OneDrive Link', key: 'folderUrl', width: 55 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF2563EB' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 30;
  }

  // Add the new submission row
  const row = worksheet.addRow(submissionRow);

  // Make the OneDrive Link column a clickable hyperlink
  const urlCell = row.getCell('folderUrl');
  if (urlCell.value && urlCell.value.toString().startsWith('http')) {
    urlCell.value = {
      text: 'Open Folder',
      hyperlink: submissionRow.folderUrl,
    };
    urlCell.font = { color: { argb: 'FF2563EB' }, underline: true };
  }

  // Write buffer and upload
  const buffer = await workbook.xlsx.writeBuffer();
  await uploadFile(token, excelPath, Buffer.from(buffer));
}
