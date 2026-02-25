import { getAccessToken, uploadFile, getFolderWebUrl, updateSubmissionTracker } from '@/lib/onedrive';

export const maxDuration = 60;

export async function POST(request) {
  try {
    const formData = await request.formData();

    const patientName = formData.get('patientName')?.toString().trim();
    const patientPhone = formData.get('patientPhone')?.toString().trim();
    const insuranceProvider = formData.get('insuranceProvider')?.toString().trim() || '';
    const policyNumber = formData.get('policyNumber')?.toString().trim() || '';
    const groupNumber = formData.get('groupNumber')?.toString().trim() || '';

    const documents = formData.getAll('documents').filter((f) => f instanceof File && f.size > 0);

    if (!patientName || !patientPhone) {
      return Response.json({ error: 'Patient Name and Phone Number are required.' }, { status: 400 });
    }

    for (const doc of documents) {
      if (doc.type !== 'application/pdf') {
        return Response.json({ error: `File "${doc.name}" is not a PDF. Only PDF files are accepted.` }, { status: 400 });
      }
      if (doc.size > 10 * 1024 * 1024) {
        return Response.json({ error: `File "${doc.name}" exceeds the 10 MB limit.` }, { status: 400 });
      }
    }

    const token = await getAccessToken();
    const folderBase = process.env.ONEDRIVE_FOLDER_PATH || 'PatientFormSubmissions';

    // Folder name: PatientName_InsuranceProvider_Timestamp
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeName = patientName.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
    const safeInsurance = insuranceProvider
      ? '_' + insuranceProvider.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_')
      : '';
    const folderName = `${safeName}${safeInsurance}_${timestamp}`;
    const submissionFolder = `${folderBase}/${folderName}`;

    // Upload documents
    const uploadedFiles = [];
    for (const doc of documents) {
      const buffer = Buffer.from(await doc.arrayBuffer());
      const filePath = `${submissionFolder}/${doc.name}`;
      await uploadFile(token, filePath, buffer);
      uploadedFiles.push(doc.name);
    }

    // Get the folder's web URL for clickable link in Excel
    const folderUrl = await getFolderWebUrl(token, submissionFolder);

    // Update Excel tracker
    await updateSubmissionTracker(token, {
      date: now.toLocaleString('en-US', { timeZone: 'America/New_York' }),
      patient: patientName,
      phone: patientPhone,
      insurance: insuranceProvider,
      policy: policyNumber,
      group: groupNumber,
      folderName: folderName,
      documents: uploadedFiles.length > 0 ? uploadedFiles.join(', ') : 'None',
      folderUrl: folderUrl,
    });

    return Response.json({
      success: true,
      message: 'Form submitted successfully! Your documents have been uploaded securely.',
    });
  } catch (error) {
    console.error('Submission error:', error);
    return Response.json(
      { error: 'An error occurred while processing your submission. Please try again.' },
      { status: 500 }
    );
  }
}
