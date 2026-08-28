const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');

const prisma = new PrismaClient();

// Setup Multer
const uploadDir = path.join(__dirname, '../../jee database/uploads');
const fullDir = path.join(uploadDir, 'full');
const previewDir = path.join(uploadDir, 'previews');

if (!fs.existsSync(fullDir)) fs.mkdirSync(fullDir, { recursive: true });
if (!fs.existsSync(previewDir)) fs.mkdirSync(previewDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, fullDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// POST /api/marketplace/upload
router.post('/upload', auth, upload.single('document'), async (req, res) => {
  try {
    const { title, isFree, price, isDownloadable } = req.body;
    
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const fileUrl = `/uploads/full/${req.file.filename}`;
    let previewUrl = null;

    // Generate preview
    try {
      const pdfBytes = fs.readFileSync(req.file.path);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      
      const previewDoc = await PDFDocument.create();
      const pageIndices = [];
      const numPagesToCopy = Math.min(2, pdfDoc.getPageCount());
      for (let i = 0; i < numPagesToCopy; i++) {
        pageIndices.push(i);
      }
      
      if (pageIndices.length > 0) {
        const copiedPages = await previewDoc.copyPages(pdfDoc, pageIndices);
        copiedPages.forEach((page) => previewDoc.addPage(page));
        
        const previewBytes = await previewDoc.save();
        const previewFilename = `preview-${req.file.filename}`;
        fs.writeFileSync(path.join(previewDir, previewFilename), previewBytes);
        previewUrl = `/uploads/previews/${previewFilename}`;
      } else {
        previewUrl = fileUrl;
      }
    } catch (pdfErr) {
      console.error('Error generating PDF preview:', pdfErr);
      previewUrl = fileUrl; // fallback if it's not a valid pdf or fails
    }

    const resource = await prisma.adminUploadedResource.create({
      data: {
        title: title || req.file.originalname,
        fileUrl,
        previewUrl,
        isFree: isFree === 'true',
        price: parseInt(price || '0'),
        isDownloadable: isDownloadable === 'true',
      }
    });

    res.json(resource);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload resource' });
  }
});

// GET /api/marketplace
router.get('/', auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    const resources = await prisma.adminUploadedResource.findMany({
      orderBy: { createdAt: 'desc' }
    });

    const hasPremiumAccess = user.plan !== 'free'; // or if admin logic exists

    const mappedResources = resources.map(res => {
      // Restrict access for free users on paid content
      if (!res.isFree && !hasPremiumAccess) {
        return {
          ...res,
          fileUrl: res.previewUrl || res.fileUrl, 
          isLocked: true 
        };
      }
      return {
        ...res,
        isLocked: false
      };
    });

    res.json(mappedResources);
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch resources' });
  }
});

// PUT /api/marketplace/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { isFree, price, isDownloadable } = req.body;
    const resource = await prisma.adminUploadedResource.update({
      where: { id: req.params.id },
      data: {
        isFree: isFree,
        price: parseInt(price || '0'),
        isDownloadable: isDownloadable,
      }
    });
    res.json(resource);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ error: 'Failed to update resource' });
  }
});

// DELETE /api/marketplace/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const resource = await prisma.adminUploadedResource.findUnique({ where: { id: req.params.id } });
    if (!resource) return res.status(404).json({ error: 'Not found' });

    // Delete files
    const fullPath = path.join(__dirname, '../../jee database', resource.fileUrl);
    const previewPath = resource.previewUrl ? path.join(__dirname, '../../jee database', resource.previewUrl) : null;
    
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    if (previewPath && fs.existsSync(previewPath)) fs.unlinkSync(previewPath);

    await prisma.adminUploadedResource.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Failed to delete resource' });
  }
});

module.exports = router;
