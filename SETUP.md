# Patient Intake Form - Setup & Deployment Guide

## Quick Overview

This is a Next.js patient intake form that:
- Collects patient info (name, phone, insurance details)
- Accepts PDF document uploads (drag & drop)
- Stores everything on your OneDrive
- Tracks all submissions in an Excel spreadsheet on OneDrive

**External users (outside your organization) can submit the form without any login.**
They never interact with Microsoft or OneDrive directly — your server handles all
uploads using app-level credentials behind the scenes.

---

## Step 1: Azure AD App Registration (One-time Setup)

You need to register an app in Azure to allow the form to access your OneDrive.

### 1.1 Register the App

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** → **App registrations** → **New registration**
3. Fill in:
   - **Name**: `Patient Intake Form`
   - **Supported account types**: "Accounts in this organizational directory only"
   - **Redirect URI**: Leave blank
4. Click **Register**
5. Copy the **Application (client) ID** — this is your `AZURE_CLIENT_ID`
6. Copy the **Directory (tenant) ID** — this is your `AZURE_TENANT_ID`

### 1.2 Create a Client Secret

1. In your app registration, go to **Certificates & secrets**
2. Click **New client secret**
3. Add a description (e.g., "Patient Form") and set expiry (24 months)
4. Click **Add**
5. **Copy the secret Value immediately** — this is your `AZURE_CLIENT_SECRET`
   (You won't be able to see it again!)

### 1.3 Set API Permissions

1. Go to **API permissions** → **Add a permission**
2. Select **Microsoft Graph** → **Application permissions**
3. Search for and add these permissions:
   - `Files.ReadWrite.All`
   - `User.Read.All`
4. Click **Grant admin consent for [your org]** (requires admin privileges)

---

## Step 2: Configure Environment Variables

1. Copy the example file:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in your values:
   ```env
   AZURE_TENANT_ID=paste-your-tenant-id
   AZURE_CLIENT_ID=paste-your-client-id
   AZURE_CLIENT_SECRET=paste-your-client-secret
   ONEDRIVE_USER_EMAIL=your-email@yourdomain.com
   ONEDRIVE_FOLDER_PATH=PatientFormSubmissions
   ```

   `ONEDRIVE_USER_EMAIL` is the Microsoft 365 email that owns the OneDrive where files will be stored.

---

## Step 3: Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the form.

---

## Step 4: Deploy to Vercel (Easiest)

### Option A: One-Click Deploy

1. Push this project to a GitHub repository
2. Go to [vercel.com](https://vercel.com) and sign in
3. Click **"Add New" → "Project"**
4. Import your GitHub repository
5. In the **Environment Variables** section, add all 5 variables from `.env.local`
6. Click **Deploy**

### Option B: Vercel CLI

```bash
npm install -g vercel
vercel
```

Then add environment variables in the Vercel dashboard under **Settings → Environment Variables**.

### Important Vercel Note

Vercel's free tier has a **4.5 MB request body limit**. If users need to upload PDFs larger than ~4 MB total, consider:
- Using **Railway.app** or **Render.com** instead (no body size limits)
- Or upgrading to Vercel Pro

---

## How It Works

When a user submits the form:

1. **Documents** are uploaded to OneDrive at:
   ```
   OneDrive / PatientFormSubmissions / 2025-01-15T10-30-00_Patient_Name / document.pdf
   ```

2. **Submission record** is added to:
   ```
   OneDrive / PatientFormSubmissions / Submissions.xlsx
   ```
   This Excel file is created automatically on the first submission and contains columns:
   - Submission Date
   - Submitter Name
   - Patient Name
   - Patient Phone
   - Insurance Provider
   - Policy Number
   - Group Number
   - Documents Uploaded

---

## Customization

- **Form fields**: Edit `app/page.js`
- **Folder structure**: Change `ONEDRIVE_FOLDER_PATH` in `.env.local`
- **Styling**: Edit `app/globals.css` and Tailwind classes in `app/page.js`
- **Branding**: Replace `public/logo.svg` with your logo

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Failed to get access token" | Check your Azure AD credentials in `.env.local` |
| "Upload failed" (403) | Ensure API permissions are granted with admin consent |
| Files not appearing in OneDrive | Verify `ONEDRIVE_USER_EMAIL` is correct |
| Large file upload fails on Vercel | Files > 4.5 MB hit Vercel's limit; deploy on Railway instead |
