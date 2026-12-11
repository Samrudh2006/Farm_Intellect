import express from 'express';
import multer from 'multer';
import { uploadDir, uploadRoot } from '../utils/upload-paths.js';
import path from 'path';
import fs from 'fs';
import { authenticate, authorize } from '../middleware/auth.js';
import { logActivity } from '../middleware/activity.js';
import prisma from '../config/database.js';
import { logger } from '../utils/logger.js';
import { scanFileForThreats } from '../utils/fileScan.js';
import {
  hasObjectStorage,
  buildDocumentObjectKey,
  putDocumentObject,
  getDocumentObject,
  moveDocumentObject,
  parseObjectReference,
  toObjectReference,
  isObjectReference,
} from '../services/document-storage.js';

const router = express.Router();

const DOCUMENT_UPLOADS_ROOT = uploadRoot('documents');
const ALLOWED_DOCUMENT_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx']);

function isPathInside(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(`${resolvedBase}${path.sep}`);
}

function safeUnlink(filePath) {
  if (!filePath || !isPathInside(DOCUMENT_UPLOADS_ROOT, filePath)) {
    logger.warn('Refused to delete file outside document uploads directory', { filePath });
    return;
  }

const safeFilePath = path.join(DOCUMENT_UPLOADS_ROOT, path.basename(filePath));
  try {
    fs.unlinkSync(safeFilePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }
}

// The upload path arrives on the request. path.basename is what makes the
// result safe, not a check afterwards: the name is reduced to a bare file name
// and re-joined to the documents directory, so no directory part a client sent
// survives into the filesystem call (CodeQL js/path-injection).
function resolveUploadedFile(filePath) {
  const fileName = path.basename(String(filePath || ''));
  if (!fileName || fileName === '.' || fileName === '..') {
    return null;
  }
  return path.join(DOCUMENT_UPLOADS_ROOT, fileName);
}

function resolveSafeDocumentPath(filePath) {
  if (!filePath || !isPathInside(DOCUMENT_UPLOADS_ROOT, filePath)) {
    return null;
  }
  return path.resolve(filePath);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir('documents'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `doc-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Allow only specific file types
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/jpg',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(file.mimetype) && ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, PDF, DOC, and DOCX files with matching extensions are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
  }
});

// Upload document
router.post('/upload', authenticate, upload.single('document'), logActivity, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type } = req.body;
    
    if (!type || !['ID_PROOF', 'ADDRESS_PROOF', 'LAND_RECORDS', 'BUSINESS_LICENSE', 'OTHER'].includes(type)) {
      return res.status(400).json({ error: 'Invalid document type' });
    }

    // The temporary upload path arrives on the request, so it is resolved
    // against the documents directory once and every later use goes through
    // that resolved value (CodeQL js/path-injection). Multer generates the
    // name, but this route should not depend on that to stay inside the
    // directory.
    const uploadedName = path.basename(String(req.file.filename || ''));
    const uploadedPath = resolveUploadedFile(req.file.path);
    if (!uploadedPath || !/^doc-\d+-\d+\.[A-Za-z0-9]+$/.test(uploadedName)) {
      if (uploadedPath) {
        safeUnlink(uploadedPath);
      }
      logger.warn('Rejected upload with an unexpected temporary path or file name', {
        userId: req.user.id,
      });
      return res.status(400).json({ error: 'Invalid upload' });
    }

    const scanResult = await scanFileForThreats(uploadedPath);
    if (scanResult.status === 'infected') {
      safeUnlink(uploadedPath);
      return res.status(400).json({ error: 'Malware detected in uploaded file.' });
    }
    if (scanResult.status === 'failed') {
      safeUnlink(uploadedPath);
      return res.status(500).json({ error: 'File scan failed. Please try again later.' });
    }

    // Object storage when it is configured, the instance temp path otherwise.
    let storedFilePath = uploadedPath;
    if (hasObjectStorage) {
      const objectKey = buildDocumentObjectKey(req.user.id, uploadedName);
      const stored = await putDocumentObject(objectKey, fs.readFileSync(uploadedPath), req.file.mimetype);
      if (stored) {
        storedFilePath = toObjectReference(stored.bucket, stored.key);
        safeUnlink(uploadedPath);
      } else {
        logger.warn('Document stored on the instance temp path: object storage is unavailable', {
          userId: req.user.id,
          fileName: uploadedName,
        });
      }
    }

    const document = await prisma.document.create({
      data: {
        userId: req.user.id,
        type,
        fileName: uploadedName,
        filePath: storedFilePath,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size
      }
    });

    res.status(201).json({
      message: 'Document uploaded successfully',
      document: {
        id: document.id,
        type: document.type,
        originalName: document.originalName,
        size: document.size,
        isVerified: document.isVerified,
        createdAt: document.createdAt,
        storage: isObjectReference(document.filePath) ? 'object' : 'temp'
      }
    });
  } catch (error) {
    logger.error('Document upload error:', error);
    
    // Clean up uploaded file if database operation failed
    if (req.file) {
      safeUnlink(resolveUploadedFile(req.file.path));
    }
    
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

// Get user documents
router.get('/my-documents', authenticate, async (req, res) => {
  try {
    const documents = await prisma.document.findMany({
      where: { userId: req.user.id, deletedAt: null },
      select: {
        id: true,
        type: true,
        originalName: true,
        size: true,
        isVerified: true,
        verifiedAt: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ documents });
  } catch (error) {
    logger.error('Get documents error:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Download document
router.get('/download/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const document = await prisma.document.findFirst({
      where: {
        id,
        userId: req.user.id,
        deletedAt: null
      }
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const objectRef = parseObjectReference(document.filePath);
    if (objectRef) {
      const object = await getDocumentObject(objectRef.bucket, objectRef.key);
      if (!object) {
        return res.status(404).json({ error: 'File not found in storage' });
      }
      res.setHeader('Content-Type', document.mimeType || object.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(document.originalName)}"`);
      return res.send(object.buffer);
    }

    const safePath = resolveSafeDocumentPath(document.filePath);
    if (!safePath) {
      return res.status(400).json({ error: 'Invalid document path' });
    }

    if (!fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'File not found on server' });
    }

    res.download(safePath, document.originalName);
  } catch (error) {
    logger.error('Document download error:', error);
    res.status(500).json({ error: 'Failed to download document' });
  }
});

// Delete document
router.delete('/:id', authenticate, logActivity, async (req, res) => {
  try {
    const { id } = req.params;

    const document = await prisma.document.findFirst({
      where: {
        id,
        userId: req.user.id,
        deletedAt: null
      }
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Move the stored object when the row points at one. A source that is
    // already gone leaves the row's location untouched instead of writing a
    // location that never existed.
    let archivedPath = document.filePath;
    const objectRef = parseObjectReference(document.filePath);

    if (objectRef) {
      const moved = await moveDocumentObject(
        objectRef.bucket,
        objectRef.key,
        `archive/${objectRef.key}`
      );
      if (moved) {
        archivedPath = toObjectReference(moved.bucket, moved.key);
      }
    } else {
      const archiveDirectory = uploadDir('archive');
      if (fs.existsSync(document.filePath)) {
        archivedPath = path.join(archiveDirectory, path.basename(document.filePath));
        fs.renameSync(document.filePath, archivedPath);
      }
    }

    await prisma.document.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        filePath: archivedPath,
      }
    });

    res.json({ message: 'Document archived successfully' });
  } catch (error) {
    logger.error('Document delete error:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// Admin routes for document verification
router.get('/pending-verification', authenticate, authorize('ADMIN', 'EXPERT'), async (req, res) => {
  try {
    const documents = await prisma.document.findMany({
      where: { isVerified: false, deletedAt: null },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    res.json({ documents });
  } catch (error) {
    logger.error('Get pending documents error:', error);
    res.status(500).json({ error: 'Failed to fetch pending documents' });
  }
});

// Verify/reject document
router.patch('/:id/verify', authenticate, authorize('ADMIN', 'EXPERT'), logActivity, async (req, res) => {
  try {
    const { id } = req.params;
    const { isVerified, rejectionReason } = req.body;

    const document = await prisma.document.findFirst({
      where: { id, deletedAt: null },
      include: { user: true }
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const updatedDocument = await prisma.document.update({
      where: { id },
      data: {
        isVerified: isVerified === true,
        verifiedAt: isVerified === true ? new Date() : null
      }
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: document.userId,
        title: isVerified ? 'Document Verified' : 'Document Rejected',
        message: isVerified 
          ? `Your ${document.type} document has been verified successfully.`
          : `Your ${document.type} document was rejected. ${rejectionReason || ''}`,
        type: isVerified ? 'SUCCESS' : 'WARNING'
      }
    });

    res.json({
      message: `Document ${isVerified ? 'verified' : 'rejected'} successfully`,
      document: updatedDocument
    });
  } catch (error) {
    logger.error('Document verification error:', error);
    res.status(500).json({ error: 'Failed to update document status' });
  }
});

export default router;
