const {
  db,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
} = require('./firebase');
const bcrypt = require('bcryptjs');

// Global registry of models for population
const modelRegistry = {};

// In-memory short-TTL cache + in-flight deduplication + version epochs to prevent stale writes
const CACHE_TTL_MS = Number(process.env.FIRESTORE_CACHE_TTL_MS || 15000);
const collectionCache = new Map(); // collectionName -> { docs, expiresAt }
const inFlightCollections = new Map(); // collectionName -> Promise<docs>
const collectionVersions = new Map(); // collectionName -> monotonic version number
const docCache = new Map(); // `${collectionName}:${id}` -> { doc, expiresAt }
const inFlightDocs = new Map(); // `${collectionName}:${id}` -> Promise<doc | null>
const docVersions = new Map(); // `${collectionName}:${id}` -> monotonic version number

function getCollectionVersion(collectionName) {
  return collectionVersions.get(collectionName) || 0;
}

function getDocVersion(key) {
  return docVersions.get(key) || 0;
}

function invalidateCollectionCache(collectionName, docId = null) {
  collectionVersions.set(collectionName, getCollectionVersion(collectionName) + 1);
  collectionCache.delete(collectionName);
  inFlightCollections.delete(collectionName);
  if (docId) {
    const key = `${collectionName}:${String(docId)}`;
    docVersions.set(key, getDocVersion(key) + 1);
    docCache.delete(key);
    inFlightDocs.delete(key);
  } else {
    const prefix = `${collectionName}:`;
    for (const k of docCache.keys()) {
      if (k.startsWith(prefix)) {
        docVersions.set(k, getDocVersion(k) + 1);
        docCache.delete(k);
      }
    }
    for (const k of inFlightDocs.keys()) {
      if (k.startsWith(prefix)) {
        docVersions.set(k, getDocVersion(k) + 1);
        inFlightDocs.delete(k);
      }
    }
  }
}

async function getCollectionDocs(collectionName) {
  const now = Date.now();
  const cached = collectionCache.get(collectionName);
  if (cached && cached.expiresAt > now) {
    return cached.docs;
  }

  if (inFlightCollections.has(collectionName)) {
    return inFlightCollections.get(collectionName);
  }

  const startVersion = getCollectionVersion(collectionName);
  const fetchPromise = (async () => {
    try {
      const colRef = collection(db, collectionName);
      const snap = await getDocs(colRef);
      const docs = [];
      snap.forEach((d) => {
        const record = { id: d.id, _id: d.id, ...d.data() };
        docs.push(record);
      });
      // Only commit snapshot to cache if no write invalidated this collection while the read was in flight
      if (getCollectionVersion(collectionName) === startVersion) {
        const expiresAt = Date.now() + CACHE_TTL_MS;
        for (const record of docs) {
          docCache.set(`${collectionName}:${record.id}`, { doc: record, expiresAt });
        }
        collectionCache.set(collectionName, { docs, expiresAt });
      }
      return docs;
    } finally {
      if (inFlightCollections.get(collectionName) === fetchPromise) {
        inFlightCollections.delete(collectionName);
      }
    }
  })();

  inFlightCollections.set(collectionName, fetchPromise);
  return fetchPromise;
}

async function getSingleDocById(collectionName, rawId) {
  const id = String(rawId || '').trim();
  if (!id || id === '__none__' || id === 'undefined' || id === 'null') {
    return null;
  }

  const now = Date.now();
  const colCached = collectionCache.get(collectionName);
  if (colCached && colCached.expiresAt > now) {
    return colCached.docs.find((d) => String(d._id || d.id) === id) || null;
  }

  const key = `${collectionName}:${id}`;
  const cachedDoc = docCache.get(key);
  if (cachedDoc && cachedDoc.expiresAt > now) {
    return cachedDoc.doc;
  }

  if (inFlightDocs.has(key)) {
    return inFlightDocs.get(key);
  }

  const startColVersion = getCollectionVersion(collectionName);
  const startDocVersion = getDocVersion(key);
  const fetchPromise = (async () => {
    try {
      const snap = await getDoc(doc(db, collectionName, id));
      if (!snap.exists()) return null;
      const record = { id: snap.id, _id: snap.id, ...snap.data() };
      if (
        getCollectionVersion(collectionName) === startColVersion &&
        getDocVersion(key) === startDocVersion
      ) {
        docCache.set(key, { doc: record, expiresAt: Date.now() + CACHE_TTL_MS });
      }
      return record;
    } finally {
      if (inFlightDocs.get(key) === fetchPromise) {
        inFlightDocs.delete(key);
      }
    }
  })();

  inFlightDocs.set(key, fetchPromise);
  return fetchPromise;
}

function extractDirectIdLookup(filter) {
  if (!filter || typeof filter !== 'object') return null;
  const keys = Object.keys(filter);
  if (keys.length !== 1) return null;
  const k = keys[0];
  if (k !== '_id' && k !== 'id') return null;
  const val = filter[k];
  if (val === null || val === undefined) return '__none__';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  return null;
}

// Helper: recursively strip undefined values because Firestore throws on undefined
function sanitizeForFirestore(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (obj instanceof Date || obj instanceof RegExp) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => (item === undefined ? null : sanitizeForFirestore(item)));
  }
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = sanitizeForFirestore(v);
    }
  }
  return clean;
}

// Helper: match document against MongoDB-style filter
function matchesFilter(docData, filter) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const key of Object.keys(filter)) {
    if (key === '$or') {
      const orList = filter.$or;
      if (!Array.isArray(orList) || orList.length === 0) continue;
      const matched = orList.some((subFilter) => matchesFilter(docData, subFilter));
      if (!matched) return false;
      continue;
    }

    if (key === '$and') {
      const andList = filter.$and;
      if (!Array.isArray(andList) || andList.length === 0) continue;
      const matched = andList.every((subFilter) => matchesFilter(docData, subFilter));
      if (!matched) return false;
      continue;
    }

    const filterVal = filter[key];
    let docVal = docData[key];

    // Special case for ID lookups
    if (key === '_id' || key === 'id') {
      docVal = String(docData._id || docData.id || '');
    }

    // Check operator conditions
    if (filterVal && typeof filterVal === 'object' && !(filterVal instanceof RegExp) && !(filterVal instanceof Date)) {
      if ('$in' in filterVal) {
        const inArray = Array.isArray(filterVal.$in) ? filterVal.$in : [filterVal.$in];
        const hasMatch = inArray.some((target) => {
          if (target instanceof RegExp) {
            return target.test(String(docVal || ''));
          }
          return String(target) === String(docVal);
        });
        if (!hasMatch) return false;
        continue;
      }

      if ('$nin' in filterVal) {
        const inArray = Array.isArray(filterVal.$nin) ? filterVal.$nin : [filterVal.$nin];
        const hasMatch = inArray.some((target) => String(target) === String(docVal));
        if (hasMatch) return false;
        continue;
      }

      if ('$regex' in filterVal) {
        try {
          const rawReg = filterVal.$regex;
          const reg = rawReg instanceof RegExp ? rawReg : new RegExp(String(rawReg), filterVal.$options || '');
          if (!reg.test(String(docVal || ''))) return false;
        } catch {
          return false;
        }
        continue;
      }

      if ('$gt' in filterVal) {
        if (!(Number(docVal) > Number(filterVal.$gt))) return false;
        continue;
      }

      if ('$gte' in filterVal) {
        if (!(Number(docVal) >= Number(filterVal.$gte))) return false;
        continue;
      }

      if ('$lt' in filterVal) {
        if (!(Number(docVal) < Number(filterVal.$lt))) return false;
        continue;
      }

      if ('$lte' in filterVal) {
        if (!(Number(docVal) <= Number(filterVal.$lte))) return false;
        continue;
      }

      if ('$ne' in filterVal) {
        if (String(docVal) === String(filterVal.$ne)) return false;
        continue;
      }

      continue;
    }

    if (filterVal instanceof RegExp) {
      if (!filterVal.test(String(docVal || ''))) return false;
      continue;
    }

    if (typeof filterVal === 'boolean') {
      if (Boolean(docVal) !== filterVal) return false;
      continue;
    }

    if (typeof filterVal === 'number') {
      if (Number(docVal) !== filterVal) return false;
      continue;
    }

    if (String(docVal || '').toLowerCase() !== String(filterVal || '').toLowerCase()) {
      return false;
    }
  }

  return true;
}

// Wrap a raw data object into a model instance
function wrapInstance(data, collectionName, modelRef) {
  if (!data) return null;

  const id = data._id || data.id ? String(data._id || data.id) : null;
  const instance = {
    ...data,
  };

  if (id) {
    instance._id = id;
    instance.id = id;
  }

  // Attach .save() method
  instance.save = async function (options = {}) {
    // If user model and password modified, hash it
    if (collectionName === 'users' && this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
    this.updatedAt = new Date().toISOString();

    const dataToSave = { ...this };
    delete dataToSave.save;
    delete dataToSave.matchPassword;
    delete dataToSave.toObject;
    delete dataToSave.toJSON;

    const cleanedData = sanitizeForFirestore(dataToSave);

    if (!this._id && !this.id) {
      // New document creation
      cleanedData.createdAt = cleanedData.createdAt || new Date().toISOString();
      const colRef = collection(db, collectionName);
      const newDocRef = await addDoc(colRef, cleanedData);
      this._id = newDocRef.id;
      this.id = newDocRef.id;
      invalidateCollectionCache(collectionName, newDocRef.id);
    } else {
      const docId = String(this._id || this.id);
      const docRef = doc(db, collectionName, docId);
      await setDoc(docRef, cleanedData, { merge: true });
      invalidateCollectionCache(collectionName, docId);
    }

    return this;
  };

  // Attach .matchPassword for users
  if (collectionName === 'users') {
    instance.matchPassword = async function (enteredPassword) {
      if (!this.password) return false;
      if (this.password === enteredPassword) return true;
      try {
        return await bcrypt.compare(enteredPassword, this.password);
      } catch {
        return false;
      }
    };
  }

  instance.toObject = function () {
    const copy = { ...this };
    delete copy.save;
    delete copy.matchPassword;
    delete copy.toObject;
    delete copy.toJSON;
    return copy;
  };

  instance.toJSON = instance.toObject;

  return instance;
}

// Chainable Query Builder
class FirestoreQuery {
  constructor(collectionName, filter = {}, isSingle = false, modelRef = null) {
    this.collectionName = collectionName;
    this.filter = filter;
    this.isSingle = isSingle;
    this.modelRef = modelRef;
    this._sort = null;
    this._skip = 0;
    this._limit = null;
    this._populates = [];
    this._selects = [];
    this._includePassword = false;
  }

  sort(sortCriteria) {
    this._sort = sortCriteria;
    return this;
  }

  skip(n) {
    this._skip = Number(n) || 0;
    return this;
  }

  limit(n) {
    this._limit = Number(n) || null;
    return this;
  }

  populate(pathOrObj, selectFields) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select: selectFields });
    } else if (typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  select(fields) {
    if (typeof fields === 'string') {
      const parts = fields.split(' ').map((p) => p.trim()).filter(Boolean);
      for (const part of parts) {
        if (part === '+password') {
          this._includePassword = true;
        } else {
          this._selects.push(part);
        }
      }
    }
    return this;
  }

  async execute() {
    // 1. Fast-path single-doc lookup by _id/id (avoids downloading the entire collection)
    const directId = extractDirectIdLookup(this.filter);
    let matched;
    if (directId !== null) {
      const single = await getSingleDocById(this.collectionName, directId);
      matched = single ? [{ ...single }] : [];
    } else {
      // 1b. Fetch from cached/deduplicated Firestore collection
      const docs = await getCollectionDocs(this.collectionName);
      // 2. Filter matching documents
      matched = docs
        .filter((item) => matchesFilter(item, this.filter))
        .map((item) => ({ ...item }));
    }

    // 3. Sort
    if (this._sort) {
      let sortKey = null;
      let sortDir = -1; // default desc

      if (typeof this._sort === 'string') {
        const trimmed = this._sort.trim();
        if (trimmed.startsWith('-')) {
          sortKey = trimmed.slice(1);
          sortDir = -1;
        } else {
          sortKey = trimmed;
          sortDir = 1;
        }
      } else if (typeof this._sort === 'object') {
        const firstKey = Object.keys(this._sort)[0];
        if (firstKey) {
          sortKey = firstKey;
          sortDir = this._sort[firstKey] === -1 || this._sort[firstKey] === 'desc' ? -1 : 1;
        }
      }

      if (sortKey) {
        matched.sort((a, b) => {
          let valA = a[sortKey] ?? '';
          let valB = b[sortKey] ?? '';
          if (typeof valA === 'number' && typeof valB === 'number') {
            return sortDir === 1 ? valA - valB : valB - valA;
          }
          const strA = String(valA ?? '');
          const strB = String(valB ?? '');
          return sortDir === 1 ? strA.localeCompare(strB) : strB.localeCompare(strA);
        });
      }
    }

    // 4. Skip & Limit
    if (this.isSingle) {
      if (matched.length === 0) return null;
      matched = [matched[0]];
    } else {
      if (this._skip > 0) {
        matched = matched.slice(this._skip);
      }
      if (this._limit !== null && this._limit !== undefined) {
        matched = matched.slice(0, this._limit);
      }
    }

    // 5. Wrap instances
    let results = matched.map((item) => wrapInstance(item, this.collectionName, this.modelRef));

    // 6. Handle Population (batched & parallelized to prevent N+1 sequential round-trips)
    if (this._populates.length > 0 && results.length > 0) {
      const getTargetModel = (path) => {
        if (path === 'instructor' || path === 'student' || path === 'user') return modelRegistry['users'];
        if (path === 'course') return modelRegistry['courses'];
        if (path === 'module') return modelRegistry['modules'];
        if (path === 'lesson' || path === 'lastAccessedLesson') return modelRegistry['lessons'];
        if (path === 'certificate') return modelRegistry['certificates'];
        if (path === 'assignment') return modelRegistry['assignments'];
        if (path === 'quiz') return modelRegistry['quizzes'];
        return null;
      };

      const projectPopulated = (docData, select) => {
        if (!docData || !select || typeof select !== 'string') return docData;
        const fields = select.split(' ').filter(Boolean);
        const projected = { _id: docData._id, id: docData.id };
        fields.forEach((f) => {
          if (docData[f] !== undefined) projected[f] = docData[f];
        });
        return projected;
      };

      await Promise.all(
        this._populates.map(async (pop) => {
          const path = pop.path;
          const select = pop.select;
          const subPopulate = pop.populate;
          const targetModel = getTargetModel(path);
          if (!targetModel) return;

          const uniqueRefIds = Array.from(
            new Set(
              results
                .map((item) => item[path])
                .filter((refId) => refId !== null && refId !== undefined && typeof refId !== 'object')
                .map((refId) => String(refId))
            )
          );
          if (uniqueRefIds.length === 0) return;

          const fetchedDocs = await Promise.all(
            uniqueRefIds.map(async (id) => [id, await targetModel.findById(id)])
          );
          const docMap = new Map(fetchedDocs);

          if (subPopulate && subPopulate.path) {
            const subTarget = getTargetModel(subPopulate.path);
            if (subTarget) {
              const subIds = Array.from(
                new Set(
                  fetchedDocs
                    .map(([, d]) => d && d[subPopulate.path])
                    .filter((id) => id && typeof id !== 'object')
                    .map((id) => String(id))
                )
              );
              const subDocs = await Promise.all(
                subIds.map(async (id) => [id, await subTarget.findById(id)])
              );
              const subMap = new Map(subDocs);
              for (const [id, d] of docMap.entries()) {
                if (d && d[subPopulate.path] && subMap.has(String(d[subPopulate.path]))) {
                  docMap.set(id, {
                    ...d,
                    [subPopulate.path]: projectPopulated(
                      subMap.get(String(d[subPopulate.path])),
                      subPopulate.select
                    ),
                  });
                }
              }
            }
          }

          for (const item of results) {
            const refId = item[path];
            if (!refId || typeof refId === 'object') continue;
            const populatedDoc = docMap.get(String(refId));
            if (populatedDoc) {
              item[path] = projectPopulated(populatedDoc, select);
            } else {
              item[path] = null;
            }
          }
        })
      );
    }

    // 7. Remove sensitive fields like password unless explicitly requested
    if (this.collectionName === 'users' && !this._includePassword) {
      results.forEach((u) => {
        delete u.password;
      });
    }

    return this.isSingle ? results[0] || null : results;
  }

  // Make awaitable (Promise-like)
  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  catch(reject) {
    return this.execute().catch(reject);
  }
}

// Factory to create a Firestore-backed Model (callable with `new Model(data)`)
function createFirestoreModel(collectionName, customMethods = {}) {
  function Model(data = {}) {
    return wrapInstance(data, collectionName, Model);
  }

  Model.collectionName = collectionName;

  Model.find = function (filter = {}) {
    return new FirestoreQuery(collectionName, filter, false, Model);
  };

  Model.findOne = function (filter = {}) {
    return new FirestoreQuery(collectionName, filter, true, Model);
  };

  Model.findById = function (id) {
    if (!id) return new FirestoreQuery(collectionName, { _id: '__none__' }, true, Model);
    const resolvedId =
      typeof id === 'object'
        ? id._id || id.id
          ? String(id._id || id.id)
          : '__none__'
        : String(id);
    return new FirestoreQuery(collectionName, { _id: resolvedId }, true, Model);
  };

  Model.create = async function (data) {
    const colRef = collection(db, collectionName);
    const isArray = Array.isArray(data);
    const items = isArray ? data : [data];
    const created = [];

    for (const item of items) {
      const payload = {
        ...item,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
      };

      // If user and password not hashed yet
      if (collectionName === 'users' && payload.password && !payload.password.startsWith('$2a$') && !payload.password.startsWith('$2b$')) {
        const salt = await bcrypt.genSalt(10);
        payload.password = await bcrypt.hash(payload.password, salt);
      }

      const cleanPayload = sanitizeForFirestore(payload);
      const docRef = await addDoc(colRef, cleanPayload);
      created.push(wrapInstance({ _id: docRef.id, id: docRef.id, ...cleanPayload }, collectionName, Model));
    }

    invalidateCollectionCache(collectionName);
    return isArray ? created : created[0];
  };

  Model.findByIdAndUpdate = async function (id, updateData, options = {}) {
    if (!id) return null;
    const docRef = doc(db, collectionName, String(id));
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) return null;

    const existingData = existingSnap.data();

    let finalUpdate = { ...updateData };

    if (updateData.$inc) {
      for (const [k, v] of Object.entries(updateData.$inc)) {
        finalUpdate[k] = (existingData[k] || 0) + Number(v);
      }
      delete finalUpdate.$inc;
    }

    if (updateData.$set) {
      Object.assign(finalUpdate, updateData.$set);
      delete finalUpdate.$set;
    }

    finalUpdate.updatedAt = new Date().toISOString();
    const cleanFinalUpdate = sanitizeForFirestore(finalUpdate);

    await updateDoc(docRef, cleanFinalUpdate);
    invalidateCollectionCache(collectionName, id);
    const updatedSnap = await getDoc(docRef);
    return wrapInstance({ _id: id, id, ...updatedSnap.data() }, collectionName, Model);
  };

  Model.findOneAndUpdate = async function (filter, updateData, options = {}) {
    const query = new FirestoreQuery(collectionName, filter, true, Model);
    const existing = await query.execute();
    if (!existing) return null;
    return await Model.findByIdAndUpdate(existing._id, updateData, options);
  };

  Model.updateOne = async function (filter, updateData, options = {}) {
    const updated = await Model.findOneAndUpdate(filter, updateData, options);
    return { matchedCount: updated ? 1 : 0, modifiedCount: updated ? 1 : 0 };
  };

  Model.updateMany = async function (filter = {}, updateData = {}) {
    const query = new FirestoreQuery(collectionName, filter, false, Model);
    const matches = await query.execute();
    if (matches.length === 0) return { matchedCount: 0, modifiedCount: 0 };
    await Promise.all(
      matches.map((m) => Model.findByIdAndUpdate(m._id, updateData))
    );
    invalidateCollectionCache(collectionName);
    return { matchedCount: matches.length, modifiedCount: matches.length };
  };

  Model.findOneAndDelete = async function (filter = {}) {
    const query = new FirestoreQuery(collectionName, filter, true, Model);
    const match = await query.execute();
    if (!match) return null;
    return await Model.findByIdAndDelete(match._id);
  };

  Model.findByIdAndDelete = async function (id) {
    if (!id) return null;
    const docRef = doc(db, collectionName, String(id));
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) return null;
    const data = { _id: id, id, ...existingSnap.data() };
    await deleteDoc(docRef);
    invalidateCollectionCache(collectionName, id);
    return wrapInstance(data, collectionName, Model);
  };

  Model.deleteOne = async function (filter) {
    const query = new FirestoreQuery(collectionName, filter, true, Model);
    const match = await query.execute();
    if (!match) return { deletedCount: 0 };
    await deleteDoc(doc(db, collectionName, match._id));
    invalidateCollectionCache(collectionName, match._id);
    return { deletedCount: 1 };
  };

  Model.deleteMany = async function (filter = {}) {
    const query = new FirestoreQuery(collectionName, filter, false, Model);
    const matches = await query.execute();
    await Promise.all(matches.map((m) => deleteDoc(doc(db, collectionName, m._id))));
    invalidateCollectionCache(collectionName);
    return { deletedCount: matches.length };
  };

  Model.countDocuments = async function (filter = {}) {
    const query = new FirestoreQuery(collectionName, filter, false, Model);
    const matches = await query.execute();
    return matches.length;
  };

  Model.aggregate = async function (pipeline = []) {
    const rawDocs = await getCollectionDocs(collectionName);
    let docs = rawDocs.map((item) => ({ ...item }));

    for (const stage of pipeline) {
      if (stage.$match) {
        docs = docs.filter((item) => matchesFilter(item, stage.$match));
      }

      if (stage.$group) {
        const groupConfig = stage.$group;
        const groupKey = groupConfig._id;
        const grouped = {};

        for (const item of docs) {
          let keyVal = null;
          if (groupKey && typeof groupKey === 'string' && groupKey.startsWith('$')) {
            keyVal = item[groupKey.slice(1)] || null;
          }

          const k = String(keyVal);
          if (!grouped[k]) {
            grouped[k] = { _id: keyVal, items: [] };
            for (const [prop, expr] of Object.entries(groupConfig)) {
              if (prop === '_id') continue;
              if (expr.$sum !== undefined) grouped[k][prop] = 0;
            }
          }

          grouped[k].items.push(item);

          for (const [prop, expr] of Object.entries(groupConfig)) {
            if (prop === '_id') continue;
            if (expr.$sum !== undefined) {
              if (typeof expr.$sum === 'number') {
                grouped[k][prop] += expr.$sum;
              } else if (typeof expr.$sum === 'string' && expr.$sum.startsWith('$')) {
                const fieldName = expr.$sum.slice(1);
                grouped[k][prop] += Number(item[fieldName] || 0);
              }
            }
          }
        }

        docs = Object.values(grouped).map((g) => {
          const out = { ...g };
          delete out.items;
          return out;
        });
      }

      if (stage.$sort) {
        const sortKey = Object.keys(stage.$sort)[0];
        const sortDir = stage.$sort[sortKey] === 1 ? 1 : -1;
        docs.sort((a, b) => {
          let valA = a[sortKey] ?? 0;
          let valB = b[sortKey] ?? 0;
          return sortDir === 1 ? valA - valB : valB - valA;
        });
      }

      if (stage.$limit) {
        docs = docs.slice(0, stage.$limit);
      }
    }

    return docs;
  };

  // Attach any custom methods passed
  Object.assign(Model, customMethods);

  // Register in model registry
  modelRegistry[collectionName] = Model;

  return Model;
}

module.exports = {
  createFirestoreModel,
  modelRegistry,
};
