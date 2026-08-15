# NCERT PDF Viewer Implementation Plan

To provide a seamless reading experience where users can view complete NCERT books page by page and download them for free, I will implement a built-in PDF viewer and populate the library with a static catalog of books.

## Proposed Changes

### 1. Static NCERT Catalog (`server/routes/ncert.js`)
Currently, the NCERT Library queries the database for books, but since the database was wiped, it is empty. 
- I will update the backend to serve a pre-configured catalog of Class 11 and Class 12 NCERT books (Physics, Chemistry, Maths).
- Each book will include a `pdfUrl` field.
> [!NOTE]
> Since we do not have the actual heavy NCERT PDFs hosted on our servers, I will temporarily use a generic placeholder PDF URL for these books. In a production environment, you would replace these URLs with your AWS S3 or Supabase storage URLs.

### 2. PDF Viewer Modal (`src/pages/NCERTLibrary.jsx`)
- **Interactive Viewer:** When a user clicks on a book, instead of a fake download toast, it will open a full-screen modal containing the PDF.
- **Page-by-page viewing:** The modal will use the browser's native PDF engine (via an `<iframe>`), which supports zooming, page navigation, and scrolling.
- **Free Downloads:** A "Download PDF" button will be present at the top of the modal, allowing all users to directly download the file. I will ensure the `isPremium` restriction is strictly removed for all NCERT content as requested.

## Open Questions
- Is using a standard browser PDF viewer (which natively supports scrolling and downloading) acceptable, or do you prefer a custom PDF rendering library (like `react-pdf`)? *The native browser viewer is highly recommended for performance and reliability.*

Please approve this plan to proceed!
