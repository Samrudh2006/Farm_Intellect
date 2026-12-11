import { supabaseAdminClient } from '../config/supabase.js';
import { logger } from '../utils/logger.js';

// Document bytes belong in object storage, not on the instance that took the
// upload: a serverless host throws /tmp away when the instance is recycled, so a
// row pointing at a temp path is a row that will not download tomorrow.
//
// Rows written before object storage was configured keep their absolute temp
// path, and rows written while no bucket is configured keep using one, so the
// switch is additive in both directions. An object row is recognised by the
// scheme prefix on the stored value rather than by a new column, which means no
// migration has to be applied before this ships.

const BUCKET = process.env.DOCUMENTS_BUCKET || 'documents';
const OBJECT_SCHEME = 'object:';

export const hasObjectStorage = Boolean(supabaseAdminClient);

export const isObjectReference = (value) =>
  typeof value === 'string' && value.startsWith(OBJECT_SCHEME);

export const toObjectReference = (bucket, key) => `${OBJECT_SCHEME}${bucket}/${key}`;

export const parseObjectReference = (value) => {
  if (!isObjectReference(value)) return null;
  const rest = value.slice(OBJECT_SCHEME.length);
  const slash = rest.indexOf('/');
  if (slash <= 0 || slash === rest.length - 1) return null;
  return { bucket: rest.slice(0, slash), key: rest.slice(slash + 1) };
};

export const buildDocumentObjectKey = (userId, fileName) => `documents/${userId}/${fileName}`;

let bucketPromise = null;
let bucketRejectionReason = hasObjectStorage
  ? null
  : 'no Supabase service-role client configured';

// Health and boot both report the mode the app is actually in. A silent fall
// back to the temp path would leave the old bug live with nobody the wiser.
export const getDocumentStorageStatus = async () => {
  if (!hasObjectStorage) {
    return { mode: 'temp', reason: bucketRejectionReason };
  }
  const ready = await ensureBucket();
  return ready
    ? { mode: 'object', bucket: BUCKET }
    : { mode: 'temp', reason: bucketRejectionReason || 'bucket unavailable' };
};

// The bucket is private: files are streamed back through the API after the same
// ownership check the temp-path download used, so nothing is readable by anyone
// who guesses a path. Creating it here keeps the setup free of a manual step and
// costs one call per instance.
const ensureBucket = () => {
  if (!hasObjectStorage) return Promise.resolve(false);
  if (!bucketPromise) {
    bucketPromise = supabaseAdminClient.storage
      .createBucket(BUCKET, { public: false })
      .then(async ({ error }) => {
        if (!error) return true;
        if (!/already exists|duplicate/i.test(error.message || '')) {
          bucketRejectionReason = `bucket unavailable: ${error.message}`;
          logger.error('Document bucket unavailable:', error.message);
          return false;
        }
        // A bucket of the same name that already existed must not be public:
        // documents are streamed back through the API, so a public bucket would
        // make every file readable by anyone who guessed its path.
        const { data, error: readError } = await supabaseAdminClient.storage.getBucket(BUCKET);
        if (readError) {
          bucketRejectionReason = `bucket check failed: ${readError.message}`;
          logger.error('Document bucket check failed:', readError.message);
          return false;
        }
        if (data && data.public) {
          bucketRejectionReason = 'existing bucket is public';
          logger.error('Document bucket is public; refusing to store documents in it');
          return false;
        }
        return true;
      })
      .catch((error) => {
        bucketRejectionReason = `bucket check threw: ${error?.message || error}`;
        logger.error('Document bucket check failed:', error?.message || error);
        return false;
      });
  }
  return bucketPromise;
};

export const putDocumentObject = async (key, buffer, contentType) => {
  if (!hasObjectStorage) return null;
  if (!(await ensureBucket())) return null;
  const { error } = await supabaseAdminClient.storage
    .from(BUCKET)
    .upload(key, buffer, { contentType: contentType || 'application/octet-stream', upsert: false });
  if (error) {
    logger.error('Document upload to object storage failed:', error.message);
    return null;
  }
  return { bucket: BUCKET, key };
};

export const getDocumentObject = async (bucket, key) => {
  if (!hasObjectStorage) return null;
  const { data, error } = await supabaseAdminClient.storage.from(bucket || BUCKET).download(key);
  if (error || !data) {
    if (error) logger.warn('Document download from object storage failed:', error.message);
    return null;
  }
  const buffer = Buffer.from(await data.arrayBuffer());
  return { buffer, contentType: data.type || 'application/octet-stream' };
};

export const moveDocumentObject = async (bucket, fromKey, toKey) => {
  if (!hasObjectStorage) return null;
  const { error } = await supabaseAdminClient.storage.from(bucket || BUCKET).move(fromKey, toKey);
  if (!error) return { bucket: bucket || BUCKET, key: toKey };

  // A move fails when the source is already gone, which is not an error worth
  // writing a new location for: the caller keeps the row as it was.
  logger.warn('Document move in object storage failed:', error.message);
  return null;
};
